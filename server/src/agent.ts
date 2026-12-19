import { claudeJson } from "./providers/claude.js";
import { geminiJson } from "./providers/gemini.js";
import { brdToolSchema, mergeSchema, replySchema } from "./schema.js";
import { mergePrompt, mergeUserPrompt, replyPrompt, replyUserPrompt, systemPrompt, userPrompt } from "./prompt.js";
import { demoBrd, demoMerge, demoReply } from "./demo.js";
import type { Answer, BrdDraft, OpenQuestion, Provider } from "./types.js";

type LiveProvider = Exclude<Provider, "demo">;

const keys: Record<LiveProvider, string> = {
  gemini: "GEMINI_API_KEY",
  claude: "ANTHROPIC_API_KEY"
};

export function activeProvider(): Provider {
  const name = (process.env.AI_PROVIDER || "gemini").toLowerCase() as LiveProvider;
  return keys[name] && process.env[keys[name]] ? name : "demo";
}

function generate<T>(provider: LiveProvider, system: string, user: string, schema: object, name: string): Promise<T> {
  return provider === "claude" ? claudeJson<T>(system, user, schema, name) : geminiJson<T>(system, user, schema);
}

export async function extractBrd(transcript: string, projectName: string): Promise<BrdDraft> {
  const provider = activeProvider();
  if (provider === "demo") return structuredClone(demoBrd);
  const brd = await generate<BrdDraft>(provider, systemPrompt, userPrompt(projectName, transcript), brdToolSchema, "record_brd");
  if (projectName) brd.projectName = projectName;
  return brd;
}

export async function mapReply(stakeholder: string, questions: OpenQuestion[], reply: string) {
  const provider = activeProvider();
  if (provider === "demo") return demoReply(questions, reply);
  const result = await generate<{ answers: { questionId: string; answer: string }[] }>(
    provider,
    replyPrompt,
    replyUserPrompt(stakeholder, questions, reply),
    replySchema,
    "record_answers"
  );
  const ids = new Set(questions.map((q) => q.id));
  return result.answers.filter((a) => ids.has(a.questionId) && a.answer.trim());
}

export async function mergeAnswers(brd: BrdDraft, answers: Answer[]) {
  const provider = activeProvider();
  if (provider === "demo") return demoMerge(brd, answers);
  return generate<{ brd: BrdDraft; changeSummary: string[] }>(
    provider,
    mergePrompt,
    mergeUserPrompt(JSON.stringify(brd, null, 2), answers),
    mergeSchema,
    "record_updated_brd"
  );
}
