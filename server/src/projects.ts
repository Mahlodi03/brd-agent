import { randomBytes, randomUUID } from "node:crypto";
import { activeProvider, extractBrd, mapReply, mergeAnswers } from "./agent.js";
import { verifyQuotes } from "./verify.js";
import { canAccess, findByToken, getProject, saveProject } from "./store.js";
import type { AnswerPageData, BrdDraft, Project, PublicUser } from "./types.js";

export class NotFoundError extends Error {}
export class BadRequestError extends Error {}

const current = (project: Project) => project.versions[project.versions.length - 1];

function ensureLinks(project: Project) {
  const brd = current(project).brd;
  const names = new Set([...brd.stakeholders.map((s) => s.name), ...brd.openQuestions.map((q) => q.askStakeholder)]);
  for (const name of names) {
    if (!project.links.some((l) => l.name === name)) {
      project.links.push({ name, token: randomBytes(12).toString("hex"), email: "" });
    }
  }
}

function sourceText(project: Project) {
  return [project.transcript, ...project.answers.map((a) => a.answer)].join("\n");
}

function upsertAnswer(project: Project, stakeholder: string, questionId: string, answer: string, source: "link" | "reply") {
  const question = current(project).brd.openQuestions.find((q) => q.id === questionId && q.askStakeholder === stakeholder);
  if (!question || !answer.trim()) return false;

  project.answers = project.answers.filter((a) => a.merged || a.questionId !== questionId);
  project.answers.push({
    questionId,
    stakeholder,
    question: question.question,
    answer: answer.trim(),
    source,
    receivedAt: new Date().toISOString(),
    merged: false
  });
  return true;
}

export async function loadProject(user: PublicUser, id: string) {
  const project = await getProject(id);
  if (!project || !canAccess(project, user)) throw new NotFoundError("That BRD doesn't exist, or it belongs to someone else.");
  return project;
}

export async function createProject(user: PublicUser, transcript: string, projectName: string) {
  const provider = user.role === "demo" ? "demo" : activeProvider();
  const brd = await extractBrd(provider, transcript, projectName);
  const { brd: checked, verifiedCount, unverifiedCount } = verifyQuotes(brd, transcript);
  const now = new Date().toISOString();

  const project: Project = {
    id: randomUUID(),
    ownerId: user.id,
    ...(user.role === "demo" ? { expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() } : {}),
    name: checked.projectName,
    createdAt: now,
    updatedAt: now,
    provider,
    transcript,
    links: [],
    answers: [],
    versions: [{ version: 1, brd: checked, createdAt: now, changeSummary: [], verifiedCount, unverifiedCount }]
  };
  ensureLinks(project);
  return saveProject(project);
}

export async function setEmail(user: PublicUser, id: string, name: string, email: string) {
  const project = await loadProject(user, id);
  const link = project.links.find((l) => l.name === name);
  if (!link) throw new NotFoundError("Stakeholder not found.");
  link.email = email.trim();
  return saveProject(project);
}

export async function addPastedReply(user: PublicUser, id: string, stakeholder: string, reply: string) {
  const project = await loadProject(user, id);
  const questions = current(project).brd.openQuestions.filter((q) => q.askStakeholder === stakeholder);
  if (!questions.length) throw new BadRequestError(`${stakeholder} has no open questions.`);

  const mapped = await mapReply(project.provider, stakeholder, questions, reply);
  const saved = mapped.filter((a) => upsertAnswer(project, stakeholder, a.questionId, a.answer, "reply")).length;
  if (!saved) throw new BadRequestError("Couldn't match that reply to any of the open questions.");

  await saveProject(project);
  return { project, saved };
}

export async function mergeProject(user: PublicUser, id: string) {
  const project = await loadProject(user, id);
  const pending = project.answers.filter((a) => !a.merged);
  if (!pending.length) throw new BadRequestError("There are no new answers to merge.");

  const latest = current(project);
  const result = await mergeAnswers(project.provider, latest.brd, pending);
  pending.forEach((a) => (a.merged = true));

  const brd: BrdDraft = { ...result.brd, projectName: latest.brd.projectName };
  const { brd: checked, verifiedCount, unverifiedCount } = verifyQuotes(brd, sourceText(project));

  project.versions.push({
    version: latest.version + 1,
    brd: checked,
    createdAt: new Date().toISOString(),
    changeSummary: result.changeSummary,
    verifiedCount,
    unverifiedCount
  });
  ensureLinks(project);
  return saveProject(project);
}

export async function answerPage(token: string): Promise<AnswerPageData> {
  const found = await findByToken(token);
  if (!found) throw new NotFoundError("This link is not valid.");
  const { project, link } = found;

  const questions = current(project)
    .brd.openQuestions.filter((q) => q.askStakeholder === link.name)
    .map((q) => ({
      id: q.id,
      question: q.question,
      answer: project.answers.find((a) => !a.merged && a.questionId === q.id)?.answer ?? ""
    }));

  return { projectName: project.name, stakeholder: link.name, questions };
}

export async function submitAnswers(token: string, answers: { questionId: string; answer: string }[]) {
  const found = await findByToken(token);
  if (!found) throw new NotFoundError("This link is not valid.");
  const { project, link } = found;

  const saved = answers.filter((a) => upsertAnswer(project, link.name, a.questionId, a.answer ?? "", "link")).length;
  if (!saved) throw new BadRequestError("Please answer at least one question.");

  await saveProject(project);
  return { saved };
}
