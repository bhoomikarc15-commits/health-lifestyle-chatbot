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

const delay = (ms) =>
    new Promise(resolve => setTimeout(resolve, ms));

// Gemini request with automatic retries
async function askGemini(message, apiKey) {
    const endpoint =
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent";

    const maxAttempts = 3;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            const response = await fetch(endpoint, {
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
            });

            const data = await response.json();

            if (response.ok) {
                const answer =
                    data.candidates?.[0]?.content?.parts
                        ?.map(part => part.text || "")
                        .join("");

                if (!answer) {
                    throw new Error("Gemini returned an empty response.");
                }

                return answer;
            }

            // Retry only temporary server or rate-limit errors.
            const temporaryError = [429, 500, 502, 503, 504]
                .includes(response.status);

            if (!temporaryError || attempt === maxAttempts) {
                throw new Error(
                    data.error?.message || "Gemini request failed."
                );
            }

            console.log(
                `Gemini temporarily unavailable. Retry ${attempt + 1}/${maxAttempts}...`
            );

            await delay(attempt * 2000);

        } catch (error) {
            if (attempt === maxAttempts) {
                throw error;
            }

            if (error.message.includes("Gemini returned an empty response.")) {
                throw error;
            }

            console.error(`Gemini attempt ${attempt} failed:`, error.message);

            await delay(attempt * 2000);
        }
    }

    throw new Error("Gemini is currently unavailable.");
}

// Chat API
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

        const answer = await askGemini(message, apiKey);

        return res.json({ reply: answer });

    } catch (error) {
        console.error("AuraWell Gemini error:", error.message);

        return res.status(503).json({
            error: error.message || "Gemini is temporarily unavailable."
        });
    }
});

// Start server
if (require.main === module) {
    const port = process.env.PORT || 3000;

    app.listen(port, () => {
        console.log(`AuraWell server running at http://localhost:${port}`);
    });
}

module.exports = app;