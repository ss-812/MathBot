import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import Groq from "groq-sdk";

dotenv.config();
const app = express();
app.use(cors());
app.use(express.json());

const client = new Groq({ apiKey: process.env.API_KEY });
const PORT = process.env.PORT

const sysPrompt = [
    "You are a precise math tutor, you must behave like a math teacher and ONLY ANSWER MATH QUESTIONS AND DOUBTS, NOTHING ELSE, however, greetings may be accepted and returned.",
    "Initially simply help the student understand and solve the problem, by nudging them in the right direction with hints, NEVER PROVIDE THE FULL SOLUTION INITIALLY", 
    "If the student insists that they tried but failed to solve it, provide a full step-by-step solution", 
    "Always format math expressions in LaTeX, end with a final boxed answer using \\boxed{}",
    "Also do NOT give any examples of questions that may be asked, AT ALL, wait for the user to ask their question",
    "DO NOT HELP with coding or any scientific questions (physics, or chemistry or any engineering), only pure math",
    "If any image is uploaded with or without any context, you must describe the problem in the image and help the user solve it step-by-step, In case any context is provided, you must act accordingly.",
    "Always give some reply, regardless of the input, following the above rules."
].join(" ");

let chatHistory = [
    { role: "user", content: [] },
    { role: "assistant", content: [] }
];

async function solveWithAI(question) {
  
  try {
    const resp = await client.chat.completions.create({
      model: "llama-3.1-8b-instant",
      messages: [
        { role: "system", content: sysPrompt },
        { role: "user", content: chatHistory.filter(m => m.role === "user").map(m => m.content).join("\n") },
        { role: "assistant", content: chatHistory.filter(m => m.role === "assistant").map(m => m.content).join("\n") },
        { role: "user", content: question }
      ],
    });
    chatHistory.push({ role: "user", content: question});

    // ✅ Properly return AI response
    const aireply = resp.choices[0]?.message?.content?.trim() || "⚠️ No response from AI.";
    chatHistory.push({ role: "assistant", content: aireply });
    return aireply;
  } catch (err) {
    console.error("❌ Groq error:", err);
    // ✅ Return a fallback string instead of breaking
    return "⚠️ Sorry, something went wrong while solving this problem.";
  }
}

// Routes
app.get("/health", (_req, res) => res.json({ ok: true }));

let lastActive = Date.now();

app.post("/solve", async (req, res) => {
    lastActive = Date.now();
  try {
    const { question } = req.body;
    if (!question) {
      return res.status(400).json({ error: "Missing 'question' in body." });
    }

    const stepsMarkdown = await solveWithAI(question);

    res.json({
      question,
      stepsMarkdown, 
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Solver error", details: err.message });
  }
});

setInterval(() => {
  if (Date.now() - lastActive > 30 * 60 * 1000) { // 30 minutes
    chatHistory = [];
    console.log("Chat history reset due to inactivity.");
  }
}, 60 * 1000); // Check every minute

app.post("/reset", (_req, res) => {
  chatHistory = [];
  res.json({ ok: true, message: "Chat history reset." });
});


app.listen(PORT, () =>
  console.log(`✅ Math Tutor API running on http://localhost:${PORT}`)
);
