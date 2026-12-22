import { useState } from "react";
import { buttonPrimary, field } from "./Brand";

interface Props {
  loading: boolean;
  demo?: boolean;
  onAnalyze: (transcript: string, projectName: string) => void;
}

export function TranscriptInput({ loading, demo = false, onAnalyze }: Props) {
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

  const ready = transcript.trim().length >= 50;

  return (
    <section className="rounded-md border border-rule bg-white">
      <div className="border-b border-rule px-5 py-4 sm:px-6">
        <label htmlFor="project-name" className="text-sm font-medium text-ink-soft">
          Project name
        </label>
        <input
          id="project-name"
          value={projectName}
          onChange={(e) => setProjectName(e.target.value)}
          placeholder="Customer loyalty app"
          className="mt-1 w-full border-0 bg-transparent p-0 text-xl font-semibold text-ink placeholder:font-normal placeholder:text-muted focus:outline-none focus-visible:outline-none"
        />
      </div>

      <div className="px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <label htmlFor="transcript" className="text-sm font-medium text-ink-soft">
            Meeting transcript or notes
          </label>
          <div className="flex gap-4 text-sm">
            <button type="button" onClick={loadSample} className="font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
              Try sample meeting
            </button>
            <label className="cursor-pointer font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
              Upload a file
              <input type="file" accept=".txt,.md,.vtt,.srt" className="sr-only" onChange={(e) => loadFile(e.target.files?.[0])} />
            </label>
          </div>
        </div>
        <textarea
          id="transcript"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={13}
          placeholder={"Thandi: The goal is to win back regular customers.\nLerato: Customers should earn a point for every R10 they spend.\n..."}
          className={`${field} mt-2 resize-y text-sm leading-relaxed`}
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-canvas/50 px-5 py-4 sm:px-6">
        <p className="text-sm text-muted">
          {loading ? "Reading the meeting. This takes up to a minute." : demo && !ready ? "Click Try sample meeting to start the demo." : ready ? `${transcript.length.toLocaleString()} characters` : "Speaker names on each line give the best results."}
        </p>
        <button type="button" disabled={loading || !ready} onClick={() => onAnalyze(transcript, projectName)} className={buttonPrimary}>
          {loading ? "Drafting..." : "Generate BRD draft"}
        </button>
      </div>
    </section>
  );
}
