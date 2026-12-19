import { extractWithClaude } from "./providers/claude.js";
import { extractWithGemini } from "./providers/gemini.js";
import { demoBrd } from "./demo.js";
import { verifyQuotes } from "./verify.js";
import type { AnalyzeResult, BrdDraft, Provider } from "./types.js";

const providers: Record<Exclude<Provider, "demo">, { key: string; extract: (t: string, p: string) => Promise<BrdDraft> }> = {
  gemini: { key: "GEMINI_API_KEY", extract: extractWithGemini },
  claude: { key: "ANTHROPIC_API_KEY", extract: extractWithClaude }
};

export function activeProvider(): Provider {
  const name = (process.env.AI_PROVIDER || "gemini").toLowerCase() as Exclude<Provider, "demo">;
  const provider = providers[name];
  return provider && process.env[provider.key] ? name : "demo";
}

export async function analyzeTranscript(transcript: string, projectName: string): Promise<AnalyzeResult> {
  const provider = activeProvider();

  if (provider === "demo") {
    return { mode: "demo", provider, ...verifyQuotes(demoBrd, transcript) };
  }

  const brd = await providers[provider].extract(transcript, projectName);
  if (projectName) brd.projectName = projectName;
  return { mode: "live", provider, ...verifyQuotes(brd, transcript) };
}
