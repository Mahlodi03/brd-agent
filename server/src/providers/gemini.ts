import { GoogleGenAI } from "@google/genai";

const busy = /\b(429|500|503|UNAVAILABLE|RESOURCE_EXHAUSTED|overloaded|high demand)\b/i;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function withRetry<T>(call: () => Promise<T>, attempts = 4): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await call();
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      if (attempt >= attempts || !busy.test(message)) throw error;
      await wait(2000 * 2 ** (attempt - 1));
    }
  }
}

export async function geminiJson<T>(system: string, user: string, schema: object): Promise<T> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await withRetry(() =>
    ai.models.generateContent({
      model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
      contents: user,
      config: {
        systemInstruction: system,
        responseMimeType: "application/json",
        responseJsonSchema: schema
      }
    })
  );

  if (!response.text) {
    throw new Error("Gemini did not return a result.");
  }

  try {
    return JSON.parse(response.text) as T;
  } catch {
    throw new Error("Gemini returned a response that was not valid JSON. Try again.");
  }
}