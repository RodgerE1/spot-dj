const { GoogleGenerativeAI } = require('@google/generative-ai');
const dotenv = require('dotenv');
dotenv.config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
    try {
        // For some versions of the SDK, listModels might be on the client or a manager
        // But the error message suggested calling ListModels. 
        // The SDK structure usually has a model manager or similar.
        // Let's try to just generate content with a very basic model or try to find the list method.
        // Actually, the error comes from the API, so the SDK is connecting.

        // If we can't list easily, let's try 'gemini-1.0-pro' which is a common alias.
        console.log("Trying gemini-1.0-pro...");
        const model = genAI.getGenerativeModel({ model: "gemini-1.0-pro" });
        const result = await model.generateContent("Test");
        console.log("gemini-1.0-pro worked!");
    } catch (error) {
        console.error("gemini-1.0-pro failed:", error.message);
    }
}

listModels();
