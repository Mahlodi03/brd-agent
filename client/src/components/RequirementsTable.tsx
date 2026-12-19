import { useState } from "react";
import type { Priority, Requirement } from "../types";

const priorityStyle: Record<Priority, string> = {
  must: "bg-rose-100 text-rose-800",
  should: "bg-amber-100 text-amber-800",
  could: "bg-sky-100 text-sky-800",
  wont: "bg-slate-100 text-slate-600"
};

export function RequirementsTable({ requirements }: { requirements: Requirement[] }) {
  const [open, setOpen] = useState<string | null>(null);

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500">
          <tr>
            <th className="py-2 pr-3">ID</th>
            <th className="py-2 pr-3">Requirement</th>
            <th className="py-2 pr-3">Type</th>
            <th className="py-2 pr-3">Priority</th>
            <th className="py-2 pr-3">Owner</th>
            <th className="py-2">Source</th>
          </tr>
        </thead>
        <tbody>
          {requirements.map((r) => (
            <RequirementRow key={r.id} requirement={r} expanded={open === r.id} onToggle={() => setOpen(open === r.id ? null : r.id)} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RequirementRow({ requirement: r, expanded, onToggle }: { requirement: Requirement; expanded: boolean; onToggle: () => void }) {
  return (
    <>
      <tr onClick={onToggle} className="cursor-pointer border-b border-slate-100 align-top hover:bg-slate-50">
        <td className="whitespace-nowrap py-3 pr-3 font-mono text-xs text-slate-500">{r.id}</td>
        <td className="py-3 pr-3">
          <div className="font-medium text-slate-900">{r.title}</div>
          <div className="text-slate-600">{r.description}</div>
        </td>
        <td className="whitespace-nowrap py-3 pr-3 text-slate-600">{r.type}</td>
        <td className="py-3 pr-3">
          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold uppercase ${priorityStyle[r.priority]}`}>{r.priority}</span>
        </td>
        <td className="py-3 pr-3 text-slate-600">{r.owner}</td>
        <td className="whitespace-nowrap py-3">
          {r.verified ? (
            <span className="text-xs font-medium text-emerald-700">✓ Verified</span>
          ) : (
            <span className="text-xs font-medium text-rose-700">⚠ Check</span>
          )}
        </td>
      </tr>
      {expanded && (
        <tr className="border-b border-slate-100 bg-slate-50">
          <td />
          <td colSpan={5} className="py-3 pr-3">
            <blockquote className="border-l-4 border-indigo-300 pl-3 italic text-slate-700">“{r.sourceQuote}”</blockquote>
            <div className="mt-3 text-xs font-semibold uppercase tracking-wide text-slate-500">Acceptance criteria</div>
            {r.acceptanceCriteria.length ? (
              <ul className="mt-1 list-disc pl-5 text-slate-700">
                {r.acceptanceCriteria.map((c) => (
                  <li key={c}>{c}</li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-rose-700">None given yet. This needs a follow-up question.</p>
            )}
          </td>
        </tr>
      )}
    </>
  );
}
