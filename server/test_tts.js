const axios = require('axios');
const fs = require('fs');

async function testTTS() {
    try {
        console.log("Testing TTS...");
        const response = await axios.post('http://localhost:3002/api/speak', {
            text: "Hello, this is a test of the emergency broadcast system.",
            voice: "en-US-GuyNeural"
        }, { responseType: 'arraybuffer' });

        console.log("TTS Success! Status:", response.status);
        console.log("Content-Type:", response.headers['content-type']);
        console.log("Data Length:", response.data.length);
        fs.writeFileSync('test_output.mp3', response.data);
        console.log("Saved to test_output.mp3");
    } catch (error) {
        console.error("TTS Failed:", error.message);
        if (error.response) {
            console.error("Response Data:", error.response.data.toString());
        }
    }
}

testTTS();
