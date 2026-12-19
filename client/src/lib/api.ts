import type { AnalyzeResult } from "../types";

export async function analyze(transcript: string, projectName: string): Promise<AnalyzeResult> {
  const response = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ transcript, projectName })
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Analysis failed.");
  return data;
}
