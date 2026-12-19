import { useState } from "react";
import type { BrdDraft, OpenQuestion } from "../types";

const reasonLabel: Record<OpenQuestion["reason"], string> = {
  vague: "Vague",
  "missing-detail": "Missing detail",
  conflict: "Conflict",
  assumption: "Assumption"
};

function groupByStakeholder(questions: OpenQuestion[]) {
  const groups = new Map<string, OpenQuestion[]>();
  for (const q of questions) {
    groups.set(q.askStakeholder, [...(groups.get(q.askStakeholder) ?? []), q]);
  }
  return [...groups.entries()];
}

function draftMessage(name: string, projectName: string, questions: OpenQuestion[]) {
  const firstName = name.split(" ")[0];
  const lines = questions.map((q, i) => `${i + 1}. ${q.question}`).join("\n");
  return `Hi ${firstName},\n\nFollowing our ${projectName} requirements meeting, I need a few quick answers to finalise the BRD:\n\n${lines}\n\nA short reply is perfect. Thanks!`;
}

export function QuestionsPanel({ brd }: { brd: BrdDraft }) {
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (name: string, questions: OpenQuestion[]) => {
    await navigator.clipboard.writeText(draftMessage(name, brd.projectName, questions));
    setCopied(name);
    setTimeout(() => setCopied(null), 2000);
  };

  if (!brd.openQuestions.length) {
    return <p className="text-slate-600">No open questions. The requirements look complete.</p>;
  }

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {groupByStakeholder(brd.openQuestions).map(([name, questions]) => (
        <div key={name} className="rounded-lg border border-slate-200 p-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="font-semibold text-slate-900">{name}</div>
              <div className="text-xs text-slate-500">{brd.stakeholders.find((s) => s.name === name)?.role}</div>
            </div>
            <button
              type="button"
              onClick={() => copy(name, questions)}
              className="rounded-lg border border-indigo-200 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-50"
            >
              {copied === name ? "Copied!" : "Copy message"}
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            {questions.map((q) => (
              <li key={q.id} className="text-sm text-slate-700">
                <span className="mr-2 rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">{reasonLabel[q.reason]}</span>
                {q.question}
                {q.relatedRequirementIds.length > 0 && (
                  <span className="ml-1 font-mono text-xs text-slate-400">({q.relatedRequirementIds.join(", ")})</span>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
