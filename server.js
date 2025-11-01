// Use CommonJS syntax for Node.js backend
const express = require('express');
const bodyParser = require('body-parser');
const dotenv = require('dotenv');
const cors = require('cors');
const { GoogleGenAI, Modality } = require('@google/genai');

// 1. Load environment variables from a .env file
dotenv.config();

// 2. Critical check for the API key. The variable MUST be named API_KEY.
const apiKey = process.env.API_KEY;
if (!apiKey) {
    console.error("ERREUR CRITIQUE : La variable API_KEY n'est pas définie dans votre fichier .env.");
    // Exit if the key is missing, as the server is useless without it.
    process.exit(1); 
}

// 3. Initialize the GoogleGenAI client with the correct modern syntax
const ai = new GoogleGenAI({ apiKey });

const app = express();
const port = 3000;

// 4. Enable CORS to allow requests from your frontend application
app.use(cors());
app.use(bodyParser.json());

// Endpoint to generate a fun fact for a player
app.post("/generate-fun-fact", async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: "Le corps de la requête doit contenir un 'prompt'." });
        }
        
        const response = await ai.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            config: {
                temperature: 0.8,
                maxOutputTokens: 100,
            }
        });

        res.json({ fact: response.text.trim().replace(/^"|"$/g, '') });

    } catch (error) {
        console.error("Erreur lors de l'appel à l'API Gemini pour l'anecdote :", error);
        res.status(500).json({ error: "Échec de la génération de l'anecdote." });
    }
});

// Endpoint to generate a Panini-style image
app.post("/generate-panini-image", async (req, res) => {
    try {
        const { prompt } = req.body;
        if (!prompt) {
            return res.status(400).json({ error: "Le corps de la requête doit contenir un 'prompt'." });
        }

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash-image',
            contents: { parts: [{ text: prompt }] },
            config: { responseModalities: [Modality.IMAGE] },
        });

        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) {
                const base64ImageBytes = part.inlineData.data;
                const imageUrl = `data:image/png;base64,${base64ImageBytes}`;
                return res.json({ imageUrl });
            }
        }

        throw new Error("Aucune donnée d'image trouvée dans la réponse de Gemini.");

    } catch (error) {
        console.error("Erreur lors de l'appel à l'API Gemini pour l'image Panini :", error);
        res.status(500).json({ error: "Échec de la génération de l'image Panini." });
    }
});

app.listen(port, () => {
    console.log(`⚽️ Serveur backend du FC Lido lancé sur http://localhost:${port}`);
    console.log("✅ Clé API chargée avec succès.");
    console.log("En attente des requêtes du frontend...");
});