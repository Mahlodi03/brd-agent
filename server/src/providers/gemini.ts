import { GoogleGenAI } from "@google/genai";

export async function geminiJson<T>(system: string, user: string, schema: object): Promise<T> {
  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  const response = await ai.models.generateContent({
    model: process.env.GEMINI_MODEL || "gemini-3.5-flash",
    contents: user,
    config: {
      systemInstruction: system,
      responseMimeType: "application/json",
      responseJsonSchema: schema
    }
  });

  if (!response.text) {
    throw new Error("Gemini did not return a result.");
  }

  try {
    return JSON.parse(response.text) as T;
  } catch {
    throw new Error("Gemini returned a response that was not valid JSON. Try again.");
  }
}
