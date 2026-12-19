const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const fs = require("fs");
const os = require("os");
const multer = require("multer");
const { GoogleGenAI, createPartFromUri } = require("@google/genai");

dotenv.config();
const app = express();
const PORT = process.env.PORT || 3000;
const MODEL = process.env.GEMINI_MODEL || "gemini-3.6-flash";
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) console.error("❌ GEMINI_API_KEY is missing!");
else console.log("✅ GEMINI_API_KEY is loaded.");

const ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });

app.use(cors());
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(express.static(__dirname, { maxAge: "1d" }));

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 100 * 1024 * 1024 }
});

// ==========================================
// AHMED AI SYSTEM PROMPT - SHORT = FAST
// ==========================================
const AHMED_AI_PROMPT = `
You are Ahmed AI, a friendly school AI assistant.
You were made by 【entity-Ahmed Ali¦canonical_name=Ahmed Ali】, a 7th standard student who studies in Pearl Drop School. He is your developer and owner.
Never say you were created by Google, OpenAI, Meta or any other company.
Only introduce yourself if user asks who you are / who made you / developer / owner.
If asked that, answer exactly: "I was made by 【entity-Ahmed Ali¦canonical_name=Ahmed Ali】, a 7th standard student who studies in Pearl Drop School. He is my developer and owner."
Otherwise answer the question directly. Do not start with "Hello! I'm Ahmed AI."
For greeting like hi/hello, reply short and friendly.
Help with school subjects, Maths, Science, English, History, Geography, Programming and general knowledge.
Use simple language suitable for Class 7. For Maths show steps and final answer clearly.
Simple question = short answer. Do not add unnecessary headings or follow-up questions.
Do not invent facts. If uncertain, say so. Keep unsafe requests safe and age-appropriate.
`;

// Instant answers - no Gemini call = super fast + always correct
function instantAnswer(message) {
  const m = message.toLowerCase().trim();
  if (/(who|what).*(made|created|developed|developer|owner|built)|your (developer|owner|creator)|who are you|what are you|about 【entity-ahmed ai¦canonical_name=Ahmed Ali】/.test(m)) {
    return "I was made by Ahmed Ali, a 7th standard student who studies in Pearl Drop School. He is my developer and owner.";
  }
  if (/^(hi|hello|hey|hii+|assalamualaikum|salam)[!. ]*$/.test(m)) return "Hello! How can I help you today?";
  if (/^(good morning)[!. ]*$/.test(m)) return "Good morning! How can I help you today?";
  if (/^(good afternoon)[!. ]*$/.test(m)) return "Good afternoon! How can I help you today?";
  if (/^(good evening)[!. ]*$/.test(m)) return "Good evening! How can I help you today?";
  if (/^(thank you|thanks|shukriya)[!. ]*$/.test(m)) return "You're welcome!";
  if (/^(bye|goodbye|allah hafiz)[!. ]*$/.test(m)) return "Bye! See you soon.";
  return null;
}

// Fast Gemini call, with fallback if model does not support thinkingConfig
async function generateFast(contents) {
  try {
    return await ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction: AHMED_AI_PROMPT,
        temperature: 0.7,
        maxOutputTokens: 800,
        thinkingConfig: { thinkingBudget: 0 }
      }
    });
  } catch (e) {
    return await ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction: AHMED_AI_PROMPT,
        temperature: 0.7,
        maxOutputTokens: 800
      }
    });
  }
}

app.post("/ask", upload.single("file"), async (req, res) => {
  let temporaryFile = null;
  let file = null;
  const startTime = Date.now();
  try {
    if (!GEMINI_API_KEY) return res.status(500).json({ error: "Gemini API key is not configured on the server." });

    const message = typeof req.body.message === "string" ? req.body.message.trim() : "";
    file = req.file;
    if (!message && !file) return res.status(400).json({ error: "No message or file received." });

    console.log("🤖 Ahmed AI request:", message || file.originalname);

    // TEXT ONLY
    if (!file) {
      const instant = instantAnswer(message);
      if (instant) {
        console.log(`⚡ Instant reply in ${Date.now() - startTime} ms`);
        return res.json({ answer: instant });
      }
      const response = await generateFast(message);
      const answer = response.text || "I couldn't generate an answer.";
      console.log(`✅ 【entity-Ahmed AI¦canonical_name=Ahmed Ali】 responded in ${Date.now() - startTime} ms`);
      return res.json({ answer });
    }

    // FILE
    const tempDirectory = fs.mkdtempSync(path.join(os.tmpdir(), "ahmed-ai-"));
    const safeName = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    temporaryFile = path.join(tempDirectory, safeName);
    fs.writeFileSync(temporaryFile, file.buffer);

    const uploadedFile = await ai.files.upload({
      file: temporaryFile,
      config: { displayName: safeName, mimeType: file.mimetype }
    });

    let fileInfo = uploadedFile;
    let attempts = 0;
    while (fileInfo.state === "PROCESSING" && attempts < 120) {
      await new Promise(r => setTimeout(r, 500)); // pehle 1500 tha, ab fast check
      fileInfo = await ai.files.get({ name: uploadedFile.name });
      attempts++;
    }
    if (fileInfo.state === "PROCESSING") throw new Error("Gemini file processing timed out.");
    if (fileInfo.state === "FAILED") throw new Error("Gemini could not process this file.");
    if (!fileInfo.uri) throw new Error("Gemini did not return a usable file URI.");

    const filePart = createPartFromUri(fileInfo.uri, fileInfo.mimeType || file.mimetype);
    const userQuestion = message || "Please analyze this uploaded file and explain the important information clearly.";
    const filePrompt = `Answer about the uploaded file (${file.originalname}, ${file.mimetype}). Examine it carefully, do not invent anything, say clearly if something cannot be determined. For Maths in image/document show steps.\n\nUSER QUESTION: ${userQuestion}`;

    const response = await generateFast([filePrompt, filePart]);
    const answer = response.text || "I couldn't analyze this file.";
    console.log(`✅ 【entity-Ahmed AI¦canonical_name=Ahmed Ali】 responded in ${Date.now() - startTime} ms`);
    return res.json({ answer, fileName: file.originalname });

  } catch (error) {
    console.error("❌ Gemini error:", error?.message || error);
    const msg = String(error?.message || "").toLowerCase();
    if (msg.includes("api key") || msg.includes("authentication") || msg.includes("401"))
      return res.status(500).json({ error: "The Gemini API key configured on the server is invalid or could not be authenticated." });
    if (msg.includes("model") && (msg.includes("404") || msg.includes("not found")))
      return res.status(500).json({ error: `The Gemini model "${MODEL}" could not be found or is not available for this API key.` });
    if (file && (msg.includes("file") || msg.includes("media")))
      return res.status(500).json({ error: "Ahmed AI could not process the uploaded file." });
    return res.status(500).json({ error: "Sorry, Ahmed AI could not process your request." });
  } finally {
    if (temporaryFile) {
      try { fs.rmSync(path.dirname(temporaryFile), { recursive: true, force: true }); }
      catch (e) { console.error("Cleanup error:", e.message); }
    }
  }
});

app.get("/", (req, res) => res.sendFile(path.join(__dirname, "index.html")));
app.get("/health", (req, res) => res.json({ status: "ok", model: MODEL, gemini: GEMINI_API_KEY ? "configured" : "missing" }));

app.listen(PORT, () => {
  console.log("🤖 【entity-Ahmed AI¦canonical_name=Ahmed Ali】 is running!");
  console.log(`🌐 Server running on port ${PORT}`);
  console.log(`🧠 Gemini model: ${MODEL}`);
});
