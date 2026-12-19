import "dotenv/config";
import express from "express";
import cors from "cors";
import { activeProvider, analyzeTranscript } from "./agent.js";
import dns from "node:dns";

dns.setDefaultResultOrder("ipv4first");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

app.get("/api/health", (_req, res) => {
  const provider = activeProvider();
  res.json({ ok: true, mode: provider === "demo" ? "demo" : "live", provider });
});

app.post("/api/analyze", async (req, res) => {
  const transcript = typeof req.body?.transcript === "string" ? req.body.transcript.trim() : "";
  const projectName = typeof req.body?.projectName === "string" ? req.body.projectName.trim() : "";

  if (transcript.length < 50) {
    res.status(400).json({ error: "Paste a transcript of at least 50 characters." });
    return;
  }

  try {
    res.json(await analyzeTranscript(transcript, projectName));
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: error instanceof Error ? error.message : "Analysis failed." });
  }
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => console.log(`BRD Agent API on http://localhost:${port}`));
