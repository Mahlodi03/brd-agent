import "dotenv/config";
import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import dns from "node:dns";
import { activeProvider } from "./agent.js";
import { listProjects } from "./store.js";
import { toPdf } from "./exports/pdf.js";
import { toDocx } from "./exports/docx.js";
import { fileName } from "./exports/shared.js";
import {
  BadRequestError,
  NotFoundError,
  addPastedReply,
  answerPage,
  createProject,
  loadProject,
  mergeProject,
  setEmail,
  submitAnswers
} from "./projects.js";

dns.setDefaultResultOrder("ipv4first");

const app = express();
app.use(cors());
app.use(express.json({ limit: "2mb" }));

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

const route =
  (handler: (req: Request, res: Response) => Promise<unknown>) => (req: Request, res: Response, next: NextFunction) =>
    handler(req, res).catch(next);

app.get("/api/health", (_req, res) => {
  const provider = activeProvider();
  res.json({ ok: true, mode: provider === "demo" ? "demo" : "live", provider });
});

app.post(
  "/api/analyze",
  route(async (req, res) => {
    const transcript = text(req.body?.transcript);
    if (transcript.length < 50) throw new BadRequestError("Paste a transcript of at least 50 characters.");
    res.json(await createProject(transcript, text(req.body?.projectName)));
  })
);

app.get(
  "/api/projects",
  route(async (_req, res) => {
    res.json(await listProjects());
  })
);

app.get(
  "/api/projects/:id",
  route(async (req, res) => {
    res.json(await loadProject(String(req.params.id)));
  })
);

app.put(
  "/api/projects/:id/links",
  route(async (req, res) => {
    res.json(await setEmail(String(req.params.id), text(req.body?.name), text(req.body?.email)));
  })
);

app.post(
  "/api/projects/:id/replies",
  route(async (req, res) => {
    const reply = text(req.body?.reply);
    if (!reply) throw new BadRequestError("Paste the stakeholder's reply first.");
    res.json(await addPastedReply(String(req.params.id), text(req.body?.stakeholder), reply));
  })
);

app.post(
  "/api/projects/:id/merge",
  route(async (req, res) => {
    res.json(await mergeProject(String(req.params.id)));
  })
);

app.get(
  "/api/projects/:id/export/:format",
  route(async (req, res) => {
    const project = await loadProject(String(req.params.id));
    const requested = Number(req.query.version);
    const version = project.versions.find((v) => v.version === requested) ?? project.versions[project.versions.length - 1];
    const format = String(req.params.format);

    if (format !== "pdf" && format !== "docx") throw new BadRequestError("Format must be pdf or docx.");

    const file = format === "pdf" ? await toPdf(version) : await toDocx(version);
    res.setHeader(
      "Content-Type",
      format === "pdf" ? "application/pdf" : "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    );
    res.setHeader("Content-Disposition", `attachment; filename="${fileName(version, format)}"`);
    res.send(file);
  })
);

app.get(
  "/api/answer/:token",
  route(async (req, res) => {
    res.json(await answerPage(String(req.params.token)));
  })
);

app.post(
  "/api/answer/:token",
  route(async (req, res) => {
    const answers = Array.isArray(req.body?.answers) ? req.body.answers : [];
    res.json(await submitAnswers(String(req.params.token), answers));
  })
);

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof NotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof BadRequestError) {
    res.status(400).json({ error: error.message });
    return;
  }
  console.error(error);
  res.status(500).json({ error: error instanceof Error ? error.message : "Something went wrong." });
});

const port = Number(process.env.PORT) || 3001;
app.listen(port, () => console.log(`BRD Agent API on http://localhost:${port}`));
