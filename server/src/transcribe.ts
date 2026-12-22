import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { FileState, GoogleGenAI, createPartFromUri, createUserContent } from "@google/genai";

export class TranscriptionError extends Error {}

const prompt = `Transcribe this meeting recording word for word.

Rules:
- Start each speaker's turn on a new line as "Name: what they said".
- Use people's real names when they introduce themselves or are addressed by name. Otherwise label them Speaker 1, Speaker 2 and so on, consistently.
- If people mention their roles, add a first line "Attendees:" listing each name with their role.
- Keep every requirement, number, date and decision exactly as spoken. Leave out filler words such as "um" and "uh".
- Return only the transcript.`;

const samplePath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../sample/transcript.txt");

export async function sampleTranscript() {
  try {
    return await fs.readFile(samplePath, "utf8");
  } catch {
    throw new TranscriptionError("The sample transcript is missing from this installation.");
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export async function transcribeRecording(filePath: string, mimeType: string) {
  try {
    return await transcribe(filePath, mimeType);
  } catch (error) {
    if (error instanceof TranscriptionError) throw error;
    console.error(error);
    throw new TranscriptionError("Gemini couldn't transcribe the recording right now. Try again in a minute, or paste a written transcript.");
  }
}

async function transcribe(filePath: string, mimeType: string) {
  if (!process.env.GEMINI_API_KEY) {
    throw new TranscriptionError("Transcribing recordings needs a GEMINI_API_KEY. Paste a written transcript instead, or add the key.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
  let file = await ai.files.upload({ file: filePath, config: { mimeType } });

  try {
    const deadline = Date.now() + 5 * 60 * 1000;
    while (file.state === FileState.PROCESSING && Date.now() < deadline) {
      await wait(3000);
      file = await ai.files.get({ name: file.name! });
    }
    if (file.state !== FileState.ACTIVE || !file.uri) {
      throw new TranscriptionError("Gemini couldn't process that recording. Check it plays, then try again.");
    }

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_TRANSCRIBE_MODEL || process.env.GEMINI_MODEL || "gemini-3.5-flash",
      contents: createUserContent([createPartFromUri(file.uri, file.mimeType ?? mimeType), prompt])
    });

    const transcript = response.text?.trim();
    if (!transcript) throw new TranscriptionError("No speech was found in that recording.");
    return transcript;
  } finally {
    if (file.name) await ai.files.delete({ name: file.name }).catch(() => undefined);
  }
}
