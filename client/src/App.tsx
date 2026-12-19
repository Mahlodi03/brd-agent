import { useState } from "react";
import { TranscriptInput } from "./components/TranscriptInput";
import { BrdView } from "./components/BrdView";
import { analyze } from "./lib/api";
import type { AnalyzeResult } from "./types";

export default function App() {
  const [result, setResult] = useState<AnalyzeResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAnalyze = async (transcript: string, projectName: string) => {
    setLoading(true);
    setError(null);
    try {
      setResult(await analyze(transcript, projectName));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-6 py-5">
          <h1 className="text-xl font-bold text-slate-900">BRD Agent</h1>
          <p className="text-sm text-slate-600">Turn a requirements meeting into a draft BRD and the follow-up questions that replace the next meeting.</p>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        <TranscriptInput loading={loading} onAnalyze={handleAnalyze} />
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
        {result && <BrdView result={result} />}
      </main>
    </div>
  );
}
