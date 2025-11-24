const axios = require('axios');
const dotenv = require('dotenv');
dotenv.config();

const API_KEY = process.env.GEMINI_API_KEY;
const URL = `https://generativelanguage.googleapis.com/v1beta/models?key=${API_KEY}`;

async function fetchModels() {
    try {
        const response = await axios.get(URL);
        console.log("Models:");
        response.data.models.forEach(m => console.log(m.name));
    } catch (error) {
        console.error("Error fetching models:", error.response ? error.response.data : error.message);
    }
}

fetchModels();
