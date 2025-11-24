const { exec } = require('child_process');

console.log("Fetching available voices...");

exec('edge-tts --list-voices', (error, stdout, stderr) => {
    if (error) {
        console.error(`exec error: ${error}`);
        return;
    }
    console.log(stdout);
});
