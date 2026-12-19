import Anthropic from "@anthropic-ai/sdk";

export async function claudeJson<T>(system: string, user: string, schema: object, name: string): Promise<T> {
  const client = new Anthropic();
  const response = await client.messages.create({
    model: process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5",
    max_tokens: 16000,
    system,
    tools: [
      {
        name,
        description: "Record the structured result.",
        input_schema: schema as Anthropic.Tool.InputSchema
      }
    ],
    tool_choice: { type: "tool", name },
    messages: [{ role: "user", content: user }]
  });

  const toolUse = response.content.find((block) => block.type === "tool_use");
  if (!toolUse || toolUse.type !== "tool_use") {
    throw new Error("Claude did not return a result.");
  }
  return toolUse.input as T;
}
