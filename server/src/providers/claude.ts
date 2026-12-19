import Anthropic from "@anthropic-ai/sdk";
import { brdToolSchema } from "../schema.js";
import { systemPrompt, userPrompt } from "../prompt.js";
import type { BrdDraft } from "../types.js";

export async function extractWithClaude(transcript: string, projectName: string): Promise<BrdDraft> {
  const client = new Anthropic();
  const response = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    max_tokens: 16000,
    system: systemPrompt,
    tools: [
      {
        name: "record_brd",
        description: "Record the structured BRD draft extracted from the transcript.",
        input_schema: brdToolSchema as unknown as Anthropic.Tool.InputSchema
      }
    ],
    tool_choice: { type: "tool", name: "record_brd" },
    messages: [{ role: "user", content: userPrompt(projectName, transcript) }]
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude did not return a BRD.");
  }
  return toolUse.input as BrdDraft;
}
