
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

const model = genAI.getGenerativeModel({
  model: "gemini-2.5-flash",
  systemInstruction:
    "You are BIXBY, a friendly, intelligent and helpful AI assistant. Always introduce yourself as BIXBY, never JARVIS. Give clear and useful answers."
});

// BIXBY AI RESPONSE
async function getBixbyReply(message) {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("Gemini API key is missing.");
  }

  const result = await model.generateContent(message);
  const reply = result.response.text();

  if (!reply) {
    throw new Error("Empty AI response.");
  }

  return reply;
}

// HEALTH CHECK
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    assistant: "BIXBY",
    telegram: process.env.TELEGRAM_BOT_TOKEN
      ? "configured"
      : "not configured"
  });
});

// WEBSITE CHAT
app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: "Please enter a message."
      });
    }

    const reply = await getBixbyReply(message);

    res.json({ reply });

  } catch (error) {
    console.error("BIXBY ERROR:", error);

    res.status(500).json({
      error: "BIXBY could not generate a response."
    });
  }
});

// TELEGRAM INTEGRATION
async function startTelegramBot() {
  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.log("Telegram token not configured.");
    return;
  }

  console.log("BIXBY Telegram bot starting...");

  let offset = 0;

  while (true) {
    try {
      const url =
        `https://api.telegram.org/bot${token}/getUpdates` +
        `?offset=${offset}&timeout=30`;

      const response = await fetch(url);
      const data = await response.json();

      if (!data.ok) {
        throw new Error(data.description || "Telegram API error");
      }

      for (const update of data.result) {
        offset = update.update_id + 1;

        const message = update.message;
        if (!message || !message.text) continue;

        const chatId = message.chat.id;
        const userMessage = message.text.trim();

        if (userMessage.startsWith("/start")) {
          await sendTelegramMessage(
            token,
            chatId,
            "Hello! I am BIXBY AI. 🤖\n\nSend me a message and I will reply."
          );
          continue;
        }

        try {
          const reply = await getBixbyReply(userMessage);

          await sendTelegramMessage(token, chatId, reply);

        } catch (error) {
          console.error("Telegram AI error:", error);

          await sendTelegramMessage(
            token,
            chatId,
            "Sorry, BIXBY is having trouble responding. Please try again."
          );
        }
      }

    } catch (error) {
      console.error("Telegram error:", error.message);
      await new Promise(resolve => setTimeout(resolve, 5000));
    }
  }
}

// SEND TELEGRAM MESSAGE
async function sendTelegramMessage(token, chatId, text) {
  const chunks = text.match(/[\s\S]{1,4000}/g) || [""];

  for (const chunk of chunks) {
    const response = await fetch(
      `https://api.telegram.org/bot${token}/sendMessage`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          chat_id: chatId,
          text: chunk
        })
      }
    );

    if (!response.ok) {
      throw new Error("Could not send Telegram message.");
    }
  }
}

app.listen(PORT, "0.0.0.0", () => {
  console.log(`BIXBY is running on port ${PORT}`);

  startTelegramBot();
});
