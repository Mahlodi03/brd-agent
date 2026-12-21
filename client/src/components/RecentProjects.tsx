import { useEffect, useState } from "react";
import type { ProjectSummary } from "../types";
import { api } from "../lib/api";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export function RecentProjects({ onOpen }: { onOpen: (id: string) => void }) {
  const [projects, setProjects] = useState<ProjectSummary[] | null>(null);

  useEffect(() => {
    api.listProjects().then(setProjects).catch(() => setProjects([]));
  }, []);

  return (
    <aside className="lg:pt-2">
      <h2 className="text-sm font-semibold text-ink">Your BRDs</h2>
      {projects && projects.length === 0 && (
        <p className="mt-3 text-sm leading-relaxed text-muted">Drafted BRDs appear here, with their versions and any answers waiting to be merged.</p>
      )}
      <ul className="mt-3 border-t border-rule">
        {projects?.map((p) => (
          <li key={p.id} className="border-b border-rule">
            <button type="button" onClick={() => onOpen(p.id)} className="group block w-full py-3.5 text-left">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-medium text-ink group-hover:underline group-hover:underline-offset-4">{p.name}</span>
                <span className="tabular shrink-0 text-xs font-semibold text-ink-soft">v{p.version}</span>
              </div>
              <div className="tabular mt-1 text-xs text-muted">
                {p.requirements} requirements, {p.openQuestions} open questions
              </div>
              <div className="mt-1 flex items-center justify-between gap-3 text-xs text-muted">
                <span>Updated {formatDate(p.updatedAt)}</span>
                {p.pendingAnswers > 0 && (
                  <span className="rounded-sm bg-approve-soft px-1.5 py-0.5 font-semibold text-approve">
                    {p.pendingAnswers} new answer{p.pendingAnswers === 1 ? "" : "s"}
                  </span>
                )}
              </div>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );
}
