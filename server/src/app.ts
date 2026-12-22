import express, { type NextFunction, type Request, type Response } from "express";
import cors from "cors";
import dns from "node:dns";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import os from "node:os";
import { promises as fs } from "node:fs";
import multer from "multer";
import { TranscriptionError, sampleTranscript, transcribeRecording } from "./transcribe.js";
import { activeProvider } from "./agent.js";
import { requireAdmin, requireUser, session, signIn, signOut, signUp, startDemo } from "./auth.js";
import { createInvite, deleteInvite, listInvites } from "./users.js";
import { listProjects, storageName } from "./store.js";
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
  saveEdits,
  setEmail,
  submitAnswers
} from "./projects.js";
import type { PublicUser } from "./types.js";

dns.setDefaultResultOrder("ipv4first");

const app = express();
app.set("trust proxy", 1);
if (process.env.NODE_ENV !== "production") app.use(cors());
app.use(express.json({ limit: "2mb" }));

const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");
const userOf = (res: Response) => res.locals.user as PublicUser;

const route =
  (handler: (req: Request, res: Response) => Promise<unknown> | unknown) => (req: Request, res: Response, next: NextFunction) =>
    Promise.resolve(handler(req, res)).catch(next);

app.get("/api/health", (_req, res) => {
  const provider = activeProvider();
  res.json({ ok: true, mode: provider === "demo" ? "demo" : "live", provider, storage: storageName });
});

app.get("/api/session", route(session));
app.post("/api/login", route(signIn));
app.post("/api/register", route(signUp));
app.post("/api/demo", route(startDemo));
app.post("/api/logout", signOut);

app.use(["/api/analyze", "/api/transcribe", "/api/projects", "/api/invites"], requireUser);
app.use("/api/invites", requireAdmin);

app.post(
  "/api/analyze",
  route(async (req, res) => {
    const transcript = text(req.body?.transcript);
    if (transcript.length < 50) throw new BadRequestError("Paste a transcript of at least 50 characters.");
    res.json(await createProject(userOf(res), transcript, text(req.body?.projectName)));
  })
);

const maxRecordingMb = 100;

const upload = multer({
  dest: os.tmpdir(),
  limits: { fileSize: maxRecordingMb * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, done) => done(null, /^(audio|video)\//.test(file.mimetype))
});

const acceptRecording = (req: Request, res: Response, next: NextFunction) =>
  upload.single("recording")(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      next(new BadRequestError(`Recordings can be up to ${maxRecordingMb} MB. Trim the recording or export it as an MP3.`));
      return;
    }
    next(error);
  });

app.post(
  "/api/transcribe",
  acceptRecording,
  route(async (req, res) => {
    const file = req.file;
    if (userOf(res).role === "demo") {
      if (file) await fs.unlink(file.path).catch(() => undefined);
      res.json({ transcript: await sampleTranscript(), demo: true });
      return;
    }
    if (!file) throw new BadRequestError("Choose an audio or video file, such as an MP3, M4A, WAV or MP4.");
    try {
      res.json({ transcript: await transcribeRecording(file.path, file.mimetype), demo: false });
    } finally {
      await fs.unlink(file.path).catch(() => undefined);
    }
  })
);

app.get(
  "/api/projects",
  route(async (_req, res) => {
    res.json(await listProjects(userOf(res)));
  })
);

app.get(
  "/api/projects/:id",
  route(async (req, res) => {
    res.json(await loadProject(userOf(res), String(req.params.id)));
  })
);

app.put(
  "/api/projects/:id/links",
  route(async (req, res) => {
    res.json(await setEmail(userOf(res), String(req.params.id), text(req.body?.name), text(req.body?.email)));
  })
);

app.post(
  "/api/projects/:id/replies",
  route(async (req, res) => {
    const reply = text(req.body?.reply);
    if (!reply) throw new BadRequestError("Paste the stakeholder's reply first.");
    res.json(await addPastedReply(userOf(res), String(req.params.id), text(req.body?.stakeholder), reply));
  })
);

app.post(
  "/api/projects/:id/merge",
  route(async (req, res) => {
    res.json(await mergeProject(userOf(res), String(req.params.id)));
  })
);

app.put(
  "/api/projects/:id/brd",
  route(async (req, res) => {
    if (!req.body || typeof req.body.brd !== "object") throw new BadRequestError("Send the edited BRD.");
    res.json(await saveEdits(userOf(res), String(req.params.id), req.body.brd, Number(req.body.baseVersion)));
  })
);

app.get(
  "/api/projects/:id/export/:format",
  route(async (req, res) => {
    const project = await loadProject(userOf(res), String(req.params.id));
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
  "/api/invites",
  route(async (_req, res) => {
    res.json(await listInvites(userOf(res)));
  })
);

app.post(
  "/api/invites",
  route(async (_req, res) => {
    const invite = await createInvite(userOf(res));
    res.json({ code: invite.id });
  })
);

app.delete(
  "/api/invites/:code",
  route(async (req, res) => {
    await deleteInvite(userOf(res), String(req.params.code));
    res.json({ ok: true });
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

const clientDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../client/dist");

if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api\/).*/, (_req, res) => {
    res.sendFile(path.join(clientDist, "index.html"));
  });
}

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof NotFoundError) {
    res.status(404).json({ error: error.message });
    return;
  }
  if (error instanceof BadRequestError || error instanceof TranscriptionError) {
    res.status(400).json({ error: error.message });
    return;
  }
  console.error(error);
  if (error instanceof Error && error.name.startsWith("Mongo")) {
    res.status(503).json({ error: "The app can't reach its database right now. Check the MONGODB_URI setting." });
    return;
  }
  res.status(500).json({ error: error instanceof Error ? error.message : "Something went wrong." });
});

export default app;
