import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import { loginUrl } from './utils/spotify';
import './App.css';

const track = {
  name: "",
  album: {
    images: [{ url: "" }]
  },
  artists: [{ name: "" }]
};

function App() {
  const [token, setToken] = useState(null);
  const [player, setPlayer] = useState(undefined);
  const [is_paused, setPaused] = useState(false);
  const [is_active, setActive] = useState(false);
  const [current_track, setTrack] = useState(track);
  const [djMode, setDjMode] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState(null);
  const [djText, setDjText] = useState("");
  const [voice, setVoice] = useState(localStorage.getItem('djVoice') || "en-US-GuyNeural"); // Default Voice
  const [trackDetails, setTrackDetails] = useState(null);

  const AVAILABLE_VOICES = [
    { name: "Guy (US Male)", id: "en-US-GuyNeural" },
    { name: "Jenny (US Female)", id: "en-US-JennyNeural" },
    { name: "Aria (US Female)", id: "en-US-AriaNeural" },
    { name: "Christopher (US Male)", id: "en-US-ChristopherNeural" },
    { name: "Eric (US Male)", id: "en-US-EricNeural" },
    { name: "Michelle (US Female)", id: "en-US-MichelleNeural" },
    { name: "Roger (US Male)", id: "en-US-RogerNeural" },
    { name: "Nova Turbo (Multilingual)", id: "en-US-NovaTurboMultilingualNeural" },
    { name: "Davis (US Male)", id: "en-US-DavisNeural" },
    { name: "Steffan (US Male)", id: "en-US-SteffanNeural" },

    { name: "Sonia (UK Female)", id: "en-GB-SoniaNeural" },
    { name: "Ryan (UK Male)", id: "en-GB-RyanNeural" },
    { name: "Natasha (AU Female)", id: "en-AU-NatashaNeural" },
    { name: "William (AU Male)", id: "en-AU-WilliamNeural" }
  ];

  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("code");
    const storedToken = localStorage.getItem('spotifyAccessToken');

    if (code) {
      setStatus("Logging in...");
      axios.post('http://localhost:3002/login', { code })
        .then(res => {
          setToken(res.data.accessToken);
          localStorage.setItem('spotifyAccessToken', res.data.accessToken);
          localStorage.setItem('spotifyRefreshToken', res.data.refreshToken);
          localStorage.setItem('spotifyExpiresIn', res.data.expiresIn);
          window.history.pushState({}, null, "/");
          setStatus("");
        })
        .catch(err => {
          console.error(err);
          setError("Login failed. Check console for details.");
          setStatus("");
        });
    } else if (storedToken) {
      setToken(storedToken);
    }
  }, []);

  useEffect(() => {
    if (!token) return;

    const script = document.createElement("script");
    script.src = "https://sdk.scdn.co/spotify-player.js";
    script.async = true;
    document.body.appendChild(script);

    window.onSpotifyWebPlaybackSDKReady = () => {
      const player = new window.Spotify.Player({
        name: 'SpotDJ Web Player',
        getOAuthToken: cb => { cb(token); },
        volume: 0.5
      });

      setPlayer(player);

      player.addListener('ready', ({ device_id }) => {
        console.log('Ready with Device ID', device_id);
        setStatus(`Device Ready: ${device_id}. Transferring playback...`);
        transferPlayback(device_id);
      });

      player.addListener('not_ready', ({ device_id }) => {
        console.log('Device ID has gone offline', device_id);
        setStatus("Device offline. Please refresh.");
      });

      player.addListener('player_state_changed', (state => {
        if (!state) {
          return;
        }
        setTrack(state.track_window.current_track);
        setPaused(state.paused);
        player.getCurrentState().then(state => {
          (!state) ? setActive(false) : setActive(true)
        });
      }));

      player.connect();
    };
  }, [token]);

  const transferPlayback = async (deviceId) => {
    try {
      await fetch('https://api.spotify.com/v1/me/player', {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          device_ids: [deviceId],
          play: true,
        }),
      });
      setStatus("Playback transferred! You can now use the DJ.");
    } catch (err) {
      console.error("Transfer failed", err);
      setStatus("Auto-transfer failed. Please select 'SpotDJ Web Player' in Spotify manually.");
    }
  };

  const [autoDj, setAutoDj] = useState(false);
  const previousTrackId = useRef(null);
  const originalVolume = useRef(0.5);

  const fadeVolume = (targetVolume, duration = 1000) => {
    if (!player) return;
    const steps = 20;
    const intervalTime = duration / steps;

    player.getVolume().then(startVolume => {
      // If we are ducking, save the start volume
      if (targetVolume < startVolume) {
        originalVolume.current = startVolume;
      }

      const volumeStep = (targetVolume - startVolume) / steps;
      let currentStep = 0;

      const interval = setInterval(() => {
        currentStep++;
        const newVolume = Math.max(0, Math.min(1, startVolume + (volumeStep * currentStep)));
        player.setVolume(newVolume);

        if (currentStep >= steps) {
          clearInterval(interval);
        }
      }, intervalTime);
    });
  };

  const duckVolume = () => fadeVolume(0.2, 1000);
  const restoreVolume = () => fadeVolume(originalVolume.current, 1000);

  // Auto-DJ Logic
  useEffect(() => {
    if (!current_track || !current_track.id) return;

    // If track changed and Auto-DJ is on
    if (previousTrackId.current && current_track.id !== previousTrackId.current && autoDj) {
      console.log("Track changed, Auto-DJ triggering...");
      // Small delay to let things settle
      setTimeout(() => {
        handleDJPlay();
      }, 2000);
    }

    previousTrackId.current = current_track.id;
  }, [current_track, autoDj]);

  // Fetch Extended Track Details
  useEffect(() => {
    if (!token || !current_track || !current_track.id) return;

    const fetchTrackDetails = async () => {
      try {
        const response = await axios.get(`https://api.spotify.com/v1/tracks/${current_track.id}`, {
          headers: {
            'Authorization': `Bearer ${token}`
          }
        });
        setTrackDetails(response.data);
      } catch (err) {
        console.error("Error fetching track details:", err);
      }
    };

    fetchTrackDetails();
  }, [current_track.id, token]);

  // Voice Loading
  const [voices, setVoices] = useState([]);



  const handleDJPlay = async () => {
    if (!current_track || !current_track.name) {
      setStatus("No track playing. Play a song on Spotify first!");
      return;
    }

    setDjMode(true);
    setDjText(""); // Clear previous text

    // 1. Get Trivia
    try {
      setStatus("Generating Trivia...");
      console.log("Requesting trivia...");
      const triviaRes = await axios.post('http://localhost:3002/api/trivia', {
        artist: current_track.artists[0].name,
        song: current_track.name
      });

      const triviaText = triviaRes.data.text;
      console.log("Trivia received:", triviaText);
      setDjText(triviaText);

      // 2. Get Audio (Blob) from Server (Edge TTS)
      setStatus("Generating Audio...");
      console.log("Requesting audio for voice:", voice);
      const audioRes = await axios.post('http://localhost:3002/api/speak', {
        text: triviaText,
        voice: voice
      }, { responseType: 'blob' });

      console.log("Audio response received:", audioRes);
      const audioUrl = URL.createObjectURL(audioRes.data);
      console.log("Audio URL (Blob):", audioUrl);

      // 3. Play Audio
      setStatus("Starting Playback...");
      const audio = new Audio(audioUrl);

      audio.onerror = (e) => {
        console.error("Audio Error:", e);
        setStatus("Error: Audio Playback Failed");
        restoreVolume();
        setDjMode(false);
      };

      // Duck music while DJ speaks
      duckVolume();

      audio.play()
        .then(() => {
          console.log("Audio playing...");
          setStatus("DJ Speaking...");
        })
        .catch(e => {
          console.error("Playback failed:", e);
          setStatus("Error: Autoplay Blocked");
          restoreVolume();
          setDjMode(false);
        });

      audio.onended = () => {
        console.log("Audio ended");
        setStatus("Playing Song...");
        restoreVolume();
        setDjMode(false);
      };

    } catch (err) {
      console.error("DJ Mode Error:", err);
      setStatus(`Error: ${err.message}`);
      restoreVolume();
      setDjMode(false);
    }
  };

  if (!token) {
    return (
      <div className="App">
        <header className="App-header">
          <h1>SpotDJ</h1>
          {error && <p style={{ color: 'red' }}>{error}</p>}
          {status && <p>{status}</p>}
          <a className="btn-spotify" href={loginUrl}>Login with Spotify</a>
        </header>
      </div>
    );
  }

  return (
    <div className="App">
      <header className="App-header">
        <h1>SpotDJ Console</h1>
        <p className="status">{status}</p>

        <div className="main-content">
          <div className="track-details-container">
            <h3>Track Details</h3>
            {trackDetails ? (
              <div className="track-details-list">
                <p><strong>Artist:</strong> {trackDetails.artists.map(a => a.name).join(', ')}</p>
                <p><strong>Song:</strong> {trackDetails.name}</p>
                <p><strong>Album:</strong> {trackDetails.album.name}</p>
                <p><strong>Release Date:</strong> {trackDetails.album.release_date}</p>
                {trackDetails.popularity && <p><strong>Popularity:</strong> {trackDetails.popularity}%</p>}
              </div>
            ) : (
              <p>Loading details...</p>
            )}
          </div>

          <div className="player-container">
            <img src={current_track.album.images[0]?.url} className="album-art" alt="" />
            <div className="track-info">
              <h2>{current_track.name}</h2>
              <h3>{current_track.artists[0]?.name}</h3>
            </div>

            <div className="dj-text-box">
              <p><strong>DJ Says:</strong> {djText || "Waiting for the DJ..."}</p>
            </div>

            <div className="controls">
              <div className="auto-dj-toggle">
                <label>
                  <input
                    type="checkbox"
                    checked={autoDj}
                    onChange={(e) => setAutoDj(e.target.checked)}
                  />
                  Auto-DJ Mode
                </label>
              </div>

              <div className="voice-selector" style={{ marginBottom: '15px' }}>
                <label style={{ marginRight: '10px', fontWeight: 'bold' }}>DJ Voice:</label>
                <select
                  value={voice}
                  onChange={(e) => {
                    setVoice(e.target.value);
                    localStorage.setItem('djVoice', e.target.value);
                  }}
                  style={{ padding: '5px', borderRadius: '5px', maxWidth: '100%' }}
                >
                  {AVAILABLE_VOICES.map(v => (
                    <option key={v.id} value={v.id}>{v.name}</option>
                  ))}
                </select>
              </div>

              <button className="btn-dj" onClick={handleDJPlay} disabled={djMode || !is_active}>
                {djMode ? "DJ Active..." : "Play with DJ Intro"}
              </button>

              <button className="btn-control" onClick={() => player.togglePlay()}>
                {is_paused ? "PLAY" : "PAUSE"}
              </button>

              <button className="btn-control" onClick={() => player.previousTrack()}>
                &lt;&lt;
              </button>

              <button className="btn-control" onClick={() => player.nextTrack()}>
                &gt;&gt;
              </button>
            </div>
          </div>

          <div className="metadata-container">
            <h3>Raw Metadata</h3>
            <pre>{JSON.stringify(current_track, null, 2)}</pre>
          </div>
        </div>
      </header>
    </div>
  );
}

export default App;


