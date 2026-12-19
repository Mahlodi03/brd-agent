import { useState } from "react";
import type { Answer, OpenQuestion, Project, StakeholderLink } from "../types";
import { api } from "../lib/api";

const reasonLabel: Record<OpenQuestion["reason"], string> = {
  vague: "Vague",
  "missing-detail": "Missing detail",
  conflict: "Conflict",
  assumption: "Assumption"
};

const answerLink = (token: string) => `${window.location.origin}/answer/${token}`;

function emailHref(link: StakeholderLink, projectName: string, questions: OpenQuestion[]) {
  const firstName = link.name.split(" ")[0];
  const subject = `${projectName}: ${questions.length} quick question${questions.length > 1 ? "s" : ""} to finalise the requirements`;
  const body = [
    `Hi ${firstName},`,
    "",
    `Following our ${projectName} requirements meeting, I need a few quick answers to finalise the BRD.`,
    "",
    `Answer here (takes about 2 minutes): ${answerLink(link.token)}`,
    "",
    ...questions.map((q, i) => `${i + 1}. ${q.question}`),
    "",
    "Or simply reply to this email with your answers.",
    "",
    "Thanks!"
  ].join("\n");
  return `mailto:${encodeURIComponent(link.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

interface Props {
  project: Project;
  onChange: (project: Project) => void;
}

export function ClarifyPanel({ project, onChange }: Props) {
  const [merging, setMerging] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const brd = project.versions[project.versions.length - 1].brd;
  const pending = project.answers.filter((a) => !a.merged);
  const stakeholders = project.links.filter((l) => brd.openQuestions.some((q) => q.askStakeholder === l.name));

  const merge = async () => {
    setMerging(true);
    setError(null);
    try {
      onChange(await api.merge(project.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Merge failed.");
    } finally {
      setMerging(false);
    }
  };

  if (!brd.openQuestions.length) {
    return <p className="text-emerald-700">All questions are answered. This BRD is ready for sign-off.</p>;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-indigo-50 p-4">
        <p className="text-sm text-indigo-900">
          <span className="font-semibold">{pending.length}</span> new answer{pending.length === 1 ? "" : "s"} waiting ·{" "}
          {brd.openQuestions.length} open question{brd.openQuestions.length === 1 ? "" : "s"}
        </p>
        <button
          type="button"
          onClick={merge}
          disabled={!pending.length || merging}
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {merging ? "Updating BRD..." : "Merge answers into BRD"}
        </button>
      </div>
      {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}

      <div className="grid gap-4 md:grid-cols-2">
        {stakeholders.map((link) => (
          <StakeholderCard
            key={link.name}
            project={project}
            link={link}
            role={brd.stakeholders.find((s) => s.name === link.name)?.role}
            questions={brd.openQuestions.filter((q) => q.askStakeholder === link.name)}
            answers={pending.filter((a) => a.stakeholder === link.name)}
            onChange={onChange}
          />
        ))}
      </div>
    </div>
  );
}

interface CardProps {
  project: Project;
  link: StakeholderLink;
  role?: string;
  questions: OpenQuestion[];
  answers: Answer[];
  onChange: (project: Project) => void;
}

function StakeholderCard({ project, link, role, questions, answers, onChange }: CardProps) {
  const [email, setEmail] = useState(link.email);
  const [copied, setCopied] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const answered = questions.filter((q) => answers.some((a) => a.questionId === q.id)).length;

  const saveEmail = async () => {
    if (email.trim() !== link.email) onChange(await api.setEmail(project.id, link.name, email));
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(answerLink(link.token));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const submitReply = async () => {
    setBusy(true);
    setMessage(null);
    try {
      const result = await api.pasteReply(project.id, link.name, reply);
      onChange(result.project);
      setMessage(`Matched ${result.saved} answer${result.saved === 1 ? "" : "s"} from the reply.`);
      setReply("");
      setPasting(false);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Couldn't read that reply.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col rounded-lg border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-semibold text-slate-900">{link.name}</div>
          <div className="text-xs text-slate-500">{role}</div>
        </div>
        <span
          className={`whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-semibold ${
            answered === questions.length ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"
          }`}
        >
          {answered}/{questions.length} answered
        </span>
      </div>

      <ul className="mt-3 flex-1 space-y-3">
        {questions.map((q) => {
          const answer = answers.find((a) => a.questionId === q.id);
          return (
            <li key={q.id} className="text-sm">
              <div className="text-slate-700">
                <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">{reasonLabel[q.reason]}</span>
                {q.question}
              </div>
              {answer && (
                <div className="mt-1 rounded-md border-l-4 border-emerald-400 bg-emerald-50 px-3 py-1.5 text-emerald-900">
                  {answer.answer}
                  <span className="ml-2 text-xs text-emerald-700">({answer.source === "link" ? "via answer link" : "from email reply"})</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        onBlur={saveEmail}
        placeholder={`${link.name.split(" ")[0]}'s email (optional)`}
        className="mt-4 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-indigo-500 focus:outline-none"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        <a
          href={emailHref({ ...link, email }, project.name, questions)}
          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
        >
          Email questions
        </a>
        <button type="button" onClick={copyLink} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50">
          {copied ? "Copied!" : "Copy answer link"}
        </button>
        <button
          type="button"
          onClick={() => setPasting(!pasting)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Paste email reply
        </button>
      </div>

      {pasting && (
        <div className="mt-3">
          <textarea
            value={reply}
            onChange={(e) => setReply(e.target.value)}
            rows={4}
            placeholder={`Paste ${link.name.split(" ")[0]}'s email reply here...`}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={submitReply}
            disabled={busy || !reply.trim()}
            className="mt-2 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            {busy ? "Reading reply..." : "Match answers"}
          </button>
        </div>
      )}
      {message && <p className="mt-2 text-xs text-slate-600">{message}</p>}
    </div>
  );
}
