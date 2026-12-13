
const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");

dotenv.config();

const app = express();
const MAX_MESSAGE_LENGTH = 4000;

app.use(cors());
app.use(express.json(express.json({limit:"10kb"}));
app.use(express.static(path.join(__dirname, "public")));
app.post("/api/chat", async (req, res) => {
    try {
        const body = req.body;
        const message =
            body && typeof body === "object" && !Array.isArray(body)
                ? body.message
                : undefined;

        if (typeof message !== "string" || !message.trim()) {
            return res.status(400).json({
                error: "Please enter a message."
            });
        }

        if (message.length > MAX_MESSAGE_LENGTH) {
            return res.status(413).json({
                error: `Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`
            });
        }

        const apiKey = process.env.GEMINI_API_KEY;

        if (!apiKey) {
            return res.status(500).json({
                error: "Gemini API key is not configured."
            });
        }

        const response = await fetch(
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "x-goog-api-key": apiKey
                },
                body: JSON.stringify({
                    system_instruction: {
                        parts: [{
                            text: "You are AuraWell, a friendly general wellness education assistant. Give clear, practical information about nutrition, hydration, sleep, exercise and stress management. Do not diagnose conditions, prescribe treatment or replace professional medical advice. For emergencies, advise contacting local emergency services."
                        }]
                    },
                    contents: [{
                        parts: [{ text: message }]
                    }]
                })
            }
        );

        const data = await response.json();

        if (!response.ok) {
            return res.status(response.status).json({
                error: data.error?.message || "Gemini request failed."
            });
        }

        const answer =
            data.candidates?.[0]?.content?.parts
                ?.map(part => part.text || "")
                .join("") || "Sorry, I couldn't generate a response.";

        res.json({ reply: answer });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            error: "Something went wrong. Please try again."
        });
    }
});

if (require.main === module) {
    const port = process.env.PORT || 3000;
    app.listen(port, () => {
        console.log(`AuraWell server running at http://localhost:${port}`);
    });
}

module.exports = app;
