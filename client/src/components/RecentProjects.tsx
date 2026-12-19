import { useEffect, useState } from "react";
import type { ProjectSummary } from "../types";
import { api } from "../lib/api";

export function RecentProjects({ onOpen }: { onOpen: (id: string) => void }) {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);

  useEffect(() => {
    api.listProjects().then(setProjects).catch(() => setProjects([]));
  }, []);

  if (!projects.length) return null;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 className="mb-3 text-lg font-semibold text-slate-900">Your BRDs</h2>
      <ul className="divide-y divide-slate-100">
        {projects.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onOpen(p.id)} className="flex w-full items-center justify-between gap-4 py-3 text-left hover:bg-slate-50">
              <div>
                <div className="font-medium text-slate-900">
                  {p.name} <span className="ml-1 text-xs font-semibold text-slate-500">v{p.version}</span>
                </div>
                <div className="text-xs text-slate-500">
                  {p.requirements} requirements · {p.openQuestions} open questions · updated {new Date(p.updatedAt).toLocaleString()}
                </div>
              </div>
              {p.pendingAnswers > 0 && (
                <span className="whitespace-nowrap rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
                  {p.pendingAnswers} new answer{p.pendingAnswers === 1 ? "" : "s"}
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
