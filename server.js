
import express from "express";
import dotenv from "dotenv";
import { GoogleGenerativeAI } from "@google/generative-ai";
import path from "path";
import { fileURLToPath } from "url";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const genAI = new GoogleGenerativeAI(
  process.env.GEMINI_API_KEY || ""
);

app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    assistant: "BIXBY"
  });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "BIXBY API key is not configured."
      });
    }

    const model = genAI.getGenerativeModel({
      model: "gemini-2.5-flash",
      systemInstruction:
        "You are BIXBY, a friendly, intelligent and helpful AI assistant. Always introduce yourself as BIXBY, never JARVIS. Give clear and useful answers."
    });

    const result = await model.generateContent(message);
    const reply = result.response.text();

    if (!reply) {
      throw new Error("Gemini returned an empty response.");
    }

    res.json({ reply });

  } catch (error) {
    console.error("BIXBY ERROR:", error);

    res.status(500).json({
      error: "BIXBY could not generate a response. Please try again."
    });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`BIXBY is running on port ${PORT}`);
});
