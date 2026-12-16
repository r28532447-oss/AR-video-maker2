import express from "express";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import path from "path";
import fs from "fs";

dotenv.config();

const app = express();
app.use(express.json({ limit: "50mb" }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// AI Script to Scenes Generator
app.post("/api/ai/generate-script", async (req, res) => {
  try {
    const { prompt, format, language } = req.body;
    if (!prompt) {
      return res.status(400).json({ error: "Prompt is required" });
    }

    if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === "MY_GEMINI_API_KEY") {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured." });
    }

    const systemInstruction = `You are an expert AR Video Director and Screenwriter. Generate a structured video script with 3 to 6 distinct scenes for format "${format}" in language "${language === 'hi' ? 'Hindi (Hinglish/Devanagari)' : 'English'}".
Return strict JSON matching the schema with title, hook, and scenes array. Each scene needs title, visualPrompt (detailed image prompt for AI generation), narration (spoken text in ${language}), and durationSeconds.`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Create a professional video script and scenes for: ${prompt}`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING },
            hook: { type: Type.STRING },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  narration: { type: Type.STRING },
                  durationSeconds: { type: Type.NUMBER }
                },
                required: ["sceneNumber", "title", "visualPrompt", "narration", "durationSeconds"]
              }
            }
          },
          required: ["title", "hook", "scenes"]
        }
      }
    });

    const rawText = response.text || "{}";
    let result;
    try {
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "").trim();
      result = JSON.parse(cleaned);
    } catch (parseErr) {
      console.error("JSON parse error on raw text:", rawText);
      return res.status(500).json({ error: "AI returned invalid JSON format." });
    }

    return res.json(result);
  } catch (error: any) {
    console.error("Generate script error:", error);
    return res.status(500).json({ error: error.message || "Failed to generate script" });
  }
});

// AI Character Consistency Prompt Generator
app.post("/api/ai/generate-character", async (req, res) => {
  try {
    const { name, description, style } = req.body;
    const systemInstruction = `You are a character designer for animated and AR videos. Create a detailed prompt for generating consistent character images in style "${style}".`;

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: `Character Name: ${name}, Description: ${description}, Style: ${style}. Generate a master prompt for image generation and a short bio.`,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            masterPrompt: { type: Type.STRING },
            bio: { type: Type.STRING },
            personality: { type: Type.STRING }
          },
          required: ["masterPrompt", "bio", "personality"]
        }
      }
    });

    const rawText = response.text || "{}";
    let result;
    try {
      const cleaned = rawText.replace(/^```json\s*/i, "").replace(/^```\s*/i, "").replace(/\s*```$/, "").trim();
      result = JSON.parse(cleaned);
    } catch (parseErr) {
      return res.status(500).json({ error: "AI returned invalid JSON format." });
    }

    return res.json(result);
  } catch (error: any) {
    console.error("Character gen error:", error);
    return res.status(500).json({ error: error.message || "Failed to generate character" });
  }
});

// Text to Speech (TTS)
app.post("/api/ai/tts", async (req, res) => {
  try {
    const { text, voiceName, language } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Text is required" });
    }

    const voice = voiceName || "Kore";
    const response = await ttsAi.models.generateContent({
      model: "gemini-3.8-flash-lite-tts",
      contents: [
        {
          role: "user",
          parts: [
            {
              text: text,
              speechMetadata: {
                style: language === 'hi' ? "Warm, expressive Hindi narrator" : "Engaging professional voiceover",
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ["AUDIO"],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: voice },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      throw new Error("Failed to generate audio stream");
    }

    return res.json({ audioBase64: base64Audio, format: "audio/wav" });
  } catch (error: any) {
    console.error("TTS error:", error);
    return res.status(500).json({ error: error.message || "Failed to synthesize speech" });
  }
});

import { fileURLToPath } from "url";
import { dirname } from "path";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Serve static frontend in production / Cloud Run
const distDir = path.resolve(__dirname, "dist");
if (fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get("*", (req, res) => {
    res.sendFile(path.join(distDir, "index.html"));
  });
}

// Start server for Cloud Run & local preview
async function startServer() {
  if (process.env.NODE_ENV !== 'production' && !process.env.PORT) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  const PORT = process.env.PORT || 3000;
  app.listen(Number(PORT), "0.0.0.0", () => {
    console.log(`AR Video Maker server running on port ${PORT}`);
  });
}

startServer();
