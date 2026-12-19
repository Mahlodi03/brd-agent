import { useState } from "react";

interface Props {
  loading: boolean;
  onAnalyze: (transcript: string, projectName: string) => void;
}

export function TranscriptInput({ loading, onAnalyze }: Props) {
  const [transcript, setTranscript] = useState("");
  const [projectName, setProjectName] = useState("");

  const loadFile = async (file: File | undefined) => {
    if (file) setTranscript(await file.text());
  };

  const loadSample = async () => {
    const response = await fetch("/sample-transcript.txt");
    setTranscript(await response.text());
    setProjectName("Coffee Shop Loyalty App");
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-end gap-4">
        <label className="flex-1 min-w-60">
          <span className="text-sm font-medium text-slate-700">Project name</span>
          <input
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="e.g. Customer Loyalty App"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
          />
        </label>
        <label className="cursor-pointer rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
          Upload .txt
          <input type="file" accept=".txt,.md,.vtt,.srt" className="hidden" onChange={(e) => loadFile(e.target.files?.[0])} />
        </label>
        <button type="button" onClick={loadSample} className="rounded-lg px-4 py-2 text-sm font-medium text-indigo-600 hover:bg-indigo-50">
          Try sample meeting
        </button>
      </div>

      <label className="mt-4 block">
        <span className="text-sm font-medium text-slate-700">Meeting transcript</span>
        <textarea
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={12}
          placeholder="Paste the transcript or notes from your requirements meeting..."
          className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm focus:border-indigo-500 focus:outline-none"
        />
      </label>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-slate-500">{transcript.length.toLocaleString()} characters</span>
        <button
          type="button"
          disabled={loading || transcript.trim().length < 50}
          onClick={() => onAnalyze(transcript, projectName)}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Analysing..." : "Generate BRD draft"}
        </button>
      </div>
    </section>
  );
}
