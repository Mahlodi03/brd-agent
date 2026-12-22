import { useState } from "react";
import { uploadRecording } from "../lib/api";
import { buttonPrimary, field } from "./Brand";

interface Props {
  loading: boolean;
  demo?: boolean;
  onAnalyze: (transcript: string, projectName: string) => void;
}

type Recording = { name: string; stage: "uploading" | "transcribing"; percent: number } | null;

const linkButton = "font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink";

export function TranscriptInput({ loading, demo = false, onAnalyze }: Props) {
  const [transcript, setTranscript] = useState("");
  const [projectName, setProjectName] = useState("");
  const [recording, setRecording] = useState<Recording>(null);
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  const loadFile = async (file: File | undefined) => {
    if (file) setTranscript(await file.text());
  };

  const loadSample = async () => {
    const response = await fetch("/sample-transcript.txt");
    setTranscript(await response.text());
    setProjectName("Coffee Shop Loyalty App");
  };

  const loadRecording = async (file: File | undefined) => {
    if (!file) return;
    setNotice(null);
    setRecording({ name: file.name, stage: "uploading", percent: 0 });
    try {
      const result = await uploadRecording(file, (percent) =>
        setRecording({ name: file.name, stage: percent >= 100 ? "transcribing" : "uploading", percent })
      );
      setTranscript(result.transcript);
      if (result.demo) setProjectName("Coffee Shop Loyalty App");
      setNotice({
        tone: "ok",
        text: result.demo
          ? "In the demo, recordings are swapped for the sample meeting's transcript."
          : "Transcribed. Check the speaker names before drafting the BRD."
      });
    } catch (e) {
      setNotice({ tone: "error", text: e instanceof Error ? e.message : "The recording couldn't be transcribed." });
    } finally {
      setRecording(null);
    }
  };

  const ready = transcript.trim().length >= 50;
  const busy = loading || recording !== null;

  const status = recording
    ? recording.stage === "uploading"
      ? `Uploading ${recording.name}: ${recording.percent}%`
      : "Transcribing the recording. Long meetings can take a few minutes."
    : loading
      ? "Reading the meeting. This takes up to a minute."
      : demo && !ready
        ? "Click Try sample meeting to start the demo."
        : ready
          ? `${transcript.length.toLocaleString()} characters`
          : "Speaker names on each line give the best results.";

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
          <div className="flex flex-wrap gap-4 text-sm">
            <button type="button" onClick={loadSample} disabled={busy} className={linkButton}>
              Try sample meeting
            </button>
            <label className={`${linkButton} ${busy ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
              Upload a recording
              <input
                type="file"
                accept="audio/*,video/*,.mp3,.m4a,.wav,.mp4,.webm,.ogg,.aac"
                className="sr-only"
                disabled={busy}
                onChange={(e) => {
                  loadRecording(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
            </label>
            <label className={`${linkButton} ${busy ? "pointer-events-none opacity-50" : "cursor-pointer"}`}>
              Upload a transcript
              <input type="file" accept=".txt,.md,.vtt,.srt" className="sr-only" disabled={busy} onChange={(e) => loadFile(e.target.files?.[0])} />
            </label>
          </div>
        </div>

        {recording && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-canvas" role="progressbar" aria-valuenow={recording.percent} aria-valuemin={0} aria-valuemax={100}>
            <div
              className={`h-full bg-ink ${recording.stage === "transcribing" ? "w-full animate-pulse" : ""}`}
              style={recording.stage === "uploading" ? { width: `${recording.percent}%` } : undefined}
            />
          </div>
        )}
        {notice && (
          <p role={notice.tone === "error" ? "alert" : "status"} className={`mt-3 text-sm ${notice.tone === "error" ? "text-conflict" : "text-approve"}`}>
            {notice.text}
          </p>
        )}

        <textarea
          id="transcript"
          value={transcript}
          onChange={(e) => setTranscript(e.target.value)}
          rows={13}
          disabled={recording !== null}
          placeholder={"Thandi: The goal is to win back regular customers.\nLerato: Customers should earn a point for every R10 they spend.\n..."}
          className={`${field} mt-2 resize-y text-sm leading-relaxed disabled:bg-canvas`}
        />
        <p className="mt-2 text-xs text-muted">Recordings up to 100 MB: MP3, M4A, WAV, MP4 or a Teams or Zoom export.</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-rule bg-canvas/50 px-5 py-4 sm:px-6">
        <p className="text-sm text-muted">{status}</p>
        <button type="button" disabled={busy || !ready} onClick={() => onAnalyze(transcript, projectName)} className={buttonPrimary}>
          {loading ? "Drafting..." : "Generate BRD draft"}
        </button>
      </div>
    </section>
  );
}
