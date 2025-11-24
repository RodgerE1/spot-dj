const fs = require('fs');

try {
    const data = fs.readFileSync('models.json', 'utf8');
    // The file might contain HTTP headers at the top if it was a raw curl dump.
    // Let's try to find the first '{'
    const jsonStart = data.indexOf('{');
    const jsonContent = data.substring(jsonStart);
    const models = JSON.parse(jsonContent);

    console.log("Available Models:");
    models.models.forEach(m => console.log(m.name));
} catch (err) {
    console.error("Error parsing models.json:", err);
}
