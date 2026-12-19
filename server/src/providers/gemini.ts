import { GoogleGenAI } from "@google/genai";
import { brdToolSchema } from "../schema.js";
import { systemPrompt, userPrompt } from "../prompt.js";
import type { BrdDraft } from "../types.js";

export async function extractWithGemini(transcript: string, projectName: string): Promise<BrdDraft> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
    contents: userPrompt(projectName, transcript),
    config: {
      systemInstruction: systemPrompt,
      responseMimeType: "application/json",
      responseJsonSchema: brdToolSchema
    }
  });

  if (!response.text) {
    throw new Error("Gemini did not return a BRD.");
  }

  try {
    return JSON.parse(response.text) as BrdDraft;
  } catch {
    throw new Error("Gemini returned a response that was not valid JSON. Try again.");
  }
}
