import { useState } from "react";
import type { Answer, OpenQuestion, Project, StakeholderLink } from "../types";
import { api } from "../lib/api";
import { buttonPrimary, field } from "./Brand";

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
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "The answers couldn't be merged. Try again.");
    } finally {
      setMerging(false);
    }
  };

  if (!brd.openQuestions.length) {
    return (
      <section className="rounded-md border border-approve/30 bg-approve-soft px-5 py-4">
        <h2 className="text-sm font-semibold text-approve">Ready for sign-off</h2>
        <p className="mt-1 text-sm text-ink">Every question is answered. Export the BRD and send it for approval.</p>
      </section>
    );
  }

  return (
    <section className="rounded-md border border-rule bg-white">
      <div className="border-b border-rule px-5 py-4">
        <h2 className="text-sm font-semibold text-ink">Close the open questions</h2>
        <p className="mt-1 text-sm leading-relaxed text-ink-soft">
          Send each person their questions. Their answers land here, then merge them into the next version.
        </p>
        <button type="button" onClick={merge} disabled={!pending.length || merging} className={`${buttonPrimary} mt-4 w-full`}>
          {merging
            ? "Updating the BRD..."
            : pending.length
              ? `Merge ${pending.length} answer${pending.length === 1 ? "" : "s"} into version ${project.versions.length + 1}`
              : "Waiting for answers"}
        </button>
        {error && <p className="mt-2 text-sm text-conflict">{error}</p>}
      </div>

      <div className="divide-y divide-rule">
        {stakeholders.map((link) => (
          <StakeholderBlock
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
    </section>
  );
}

interface BlockProps {
  project: Project;
  link: StakeholderLink;
  role?: string;
  questions: OpenQuestion[];
  answers: Answer[];
  onChange: (project: Project) => void;
}

const smallButton = "rounded-md border border-rule px-2.5 py-1.5 text-xs font-semibold text-ink hover:border-ink-soft";

function StakeholderBlock({ project, link, role, questions, answers, onChange }: BlockProps) {
  const [email, setEmail] = useState(link.email);
  const [copied, setCopied] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [reply, setReply] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const answered = questions.filter((q) => answers.some((a) => a.questionId === q.id)).length;
  const firstName = link.name.split(" ")[0];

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
      setMessage(`Matched ${result.saved} answer${result.saved === 1 ? "" : "s"} from ${firstName}'s reply.`);
      setReply("");
      setPasting(false);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "That reply couldn't be read.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="px-5 py-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="font-semibold text-ink">{link.name}</div>
          {role && <div className="text-xs text-muted">{role}</div>}
        </div>
        <span className={`tabular shrink-0 text-xs font-semibold ${answered === questions.length ? "text-approve" : "text-attention"}`}>
          {answered} of {questions.length} answered
        </span>
      </div>

      <ul className="mt-3 space-y-3">
        {questions.map((q) => {
          const answer = answers.find((a) => a.questionId === q.id);
          return (
            <li key={q.id} className="text-sm leading-relaxed">
              <p className="text-ink">{q.question}</p>
              {answer && (
                <div className="mt-1.5 border-l-2 border-approve bg-approve-soft px-3 py-2 font-serif text-ink">
                  {answer.answer}
                  <div className="mt-1 font-sans text-xs text-approve">{answer.source === "link" ? "Answered via link" : "From email reply"}</div>
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <label className="mt-4 block">
        <span className="sr-only">{firstName}'s email</span>
        <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={saveEmail} placeholder={`${firstName}'s email (optional)`} className={`${field} text-sm`} />
      </label>

      <div className="mt-2 flex flex-wrap gap-2">
        <a href={emailHref({ ...link, email }, project.name, questions)} className="rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-ink-soft">
          Email questions
        </a>
        <button type="button" onClick={copyLink} className={smallButton}>
          {copied ? "Link copied" : "Copy answer link"}
        </button>
        <button type="button" onClick={() => setPasting(!pasting)} aria-expanded={pasting} className={smallButton}>
          Paste email reply
        </button>
      </div>

      {pasting && (
        <div className="mt-3">
          <textarea value={reply} onChange={(e) => setReply(e.target.value)} rows={4} placeholder={`Paste ${firstName}'s reply here`} className={`${field} text-sm`} />
          <button type="button" onClick={submitReply} disabled={busy || !reply.trim()} className={`${buttonPrimary} mt-2 px-3 py-1.5 text-xs`}>
            {busy ? "Reading the reply..." : "Match answers"}
          </button>
        </div>
      )}
      {message && <p className="mt-2 text-xs text-ink-soft">{message}</p>}
    </div>
  );
}
