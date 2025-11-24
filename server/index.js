const express = require('express');
const SpotifyWebApi = require('spotify-web-api-node');
const cors = require('cors');
const dotenv = require('dotenv');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const googleTTS = require('google-tts-api');
const fs = require('fs');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const spotifyApi = new SpotifyWebApi({
  clientId: process.env.SPOTIFY_CLIENT_ID,
  clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
  redirectUri: process.env.SPOTIFY_REDIRECT_URI
});

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

app.post('/login', (req, res) => {
  const code = req.body.code;
  spotifyApi.authorizationCodeGrant(code)
    .then(data => {
      res.json({
        accessToken: data.body.access_token,
        refreshToken: data.body.refresh_token,
        expiresIn: data.body.expires_in,
      });
    })
    .catch(err => {
      console.log(err);
      res.sendStatus(400);
    });
});

app.post('/refresh', (req, res) => {
  const refreshToken = req.body.refreshToken;
  const spotifyApi = new SpotifyWebApi({
    clientId: process.env.SPOTIFY_CLIENT_ID,
    clientSecret: process.env.SPOTIFY_CLIENT_SECRET,
    redirectUri: process.env.SPOTIFY_REDIRECT_URI,
    refreshToken,
  });

  spotifyApi.refreshAccessToken()
    .then(data => {
      res.json({
        accessToken: data.body.access_token,
        expiresIn: data.body.expires_in,
      });
    })
    .catch(err => {
      console.log(err);
      res.sendStatus(400);
    });
});

const DJ_PROMPT = "Write a short, interesting, 1-sentence trivia fact about the song. Then announce the song in a style that matches the song’s emotional feel. Match the mood, intensity, genre, and energy of the track. Use a DJ style that sounds like it belongs to that emotion. IMPORTANT: Do not include any stage directions, voice descriptions, or text in parentheses. Only write the exact words the DJ should speak. Keep the total response short, under 15 seconds of speaking time (maximum 30 words). Do not start with 'Did you know' or 'Here is a fact'. Just jump right into the trivia.";

app.post('/api/trivia', async (req, res) => {
  const { artist, song } = req.body;
  try {
    console.log(`Generating trivia for: ${song} by ${artist}`);
    fs.appendFileSync('server.log', `Generating trivia for: ${song} by ${artist}\n`);

    // Use gemini-2.0-flash as found in available models
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    const prompt = `${DJ_PROMPT} Song: "${song}" by "${artist}".`;

    const result = await model.generateContent(prompt);
    const response = await result.response;
    const text = response.text();

    console.log(`Generated Trivia: ${text}`);
    fs.appendFileSync('server.log', `Generated Trivia: ${text}\n`);

    res.json({ text });
  } catch (error) {
    const errorMsg = `Trivia Error: ${error.message}\nStack: ${error.stack}\n`;
    console.error(errorMsg);
    fs.appendFileSync('server_error.log', errorMsg);
    res.status(500).json({ error: 'Failed to generate trivia', details: error.message });
  }
});

const { spawn } = require('child_process');

app.post('/api/speak', async (req, res) => {
  const { text, voice = 'en-US-GuyNeural' } = req.body;
  try {
    console.log(`Generating speech with voice: ${voice}`);

    const outputFile = './temp_audio.mp3';

    // Delete existing file to prevent serving stale audio
    if (fs.existsSync(outputFile)) {
      fs.unlinkSync(outputFile);
    }

    // Sanitize text to remove problematic characters
    const sanitizedText = text
      .replace(/[\u2018\u2019]/g, "'") // Replace smart quotes
      .replace(/[\u201C\u201D]/g, '"') // Replace smart double quotes
      .replace(/\u2026/g, "...")       // Replace ellipsis
      .replace(/[^\x00-\x7F]/g, "");   // Remove non-ASCII characters as a fallback

    console.log(`Sanitized text: ${sanitizedText}`);

    // Use spawn to avoid shell escaping issues
    const args = ['--voice', voice, '--text', sanitizedText, '--write-media', outputFile];
    const ttsProcess = spawn('edge-tts', args);

    let stderrData = '';

    ttsProcess.stderr.on('data', (data) => {
      stderrData += data;
    });

    ttsProcess.on('close', (code) => {
      if (code !== 0) {
        const msg = `edge-tts exited with code ${code}\nstderr: ${stderrData}\n`;
        console.error(msg);
        fs.appendFileSync('server_error.log', msg);
        return res.status(500).json({ error: 'Failed to generate speech', details: stderrData });
      }

      if (!fs.existsSync(outputFile)) {
        console.error('Output file not found after successful exit');
        return res.status(500).json({ error: 'Audio generation failed' });
      }

      // Stream the file back
      const stat = fs.statSync(outputFile);
      res.writeHead(200, {
        'Content-Type': 'audio/mpeg',
        'Content-Length': stat.size
      });

      const readStream = fs.createReadStream(outputFile);
      readStream.pipe(res);
    });

    ttsProcess.on('error', (err) => {
      const msg = `Failed to start edge-tts process: ${err.message}\n`;
      console.error(msg);
      fs.appendFileSync('server_error.log', msg);
      res.status(500).json({ error: 'Failed to start TTS process' });
    });

  } catch (error) {
    console.error("TTS Error:", error);
    res.status(500).json({ error: 'Failed to generate speech' });
  }
});

const PORT = 3002;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});


