import type { ReactNode } from "react";
import type { AnalyzeResult } from "../types";
import { RequirementsTable } from "./RequirementsTable";
import { QuestionsPanel } from "./QuestionsPanel";
import { downloadFile, toMarkdown } from "../lib/markdown";

function Card({ title, aside, children }: { title: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function BulletList({ items }: { items: string[] }) {
  if (!items.length) return <p className="text-sm text-slate-500">None recorded.</p>;
  return (
    <ul className="list-disc space-y-1 pl-5 text-sm text-slate-700">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Stat({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <div className={`text-2xl font-bold ${tone}`}>{value}</div>
      <div className="text-xs text-slate-500">{label}</div>
    </div>
  );
}

export function BrdView({ result }: { result: AnalyzeResult }) {
  const { brd } = result;
  const exportMarkdown = () => {
    const slug = brd.projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brd";
    downloadFile(`${slug}-brd.md`, toMarkdown(brd));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">{brd.projectName}</h2>
          {result.mode === "live" && <p className="text-sm text-slate-500">Analysed with {result.provider === "gemini" ? "Google Gemini" : "Claude"}</p>}
          {result.mode === "demo" && (
            <p className="text-sm text-amber-700">Demo mode: add a GEMINI_API_KEY (or ANTHROPIC_API_KEY) to server/.env to analyse your own transcripts.</p>
          )}
        </div>
        <button type="button" onClick={exportMarkdown} className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-700">
          Export BRD (.md)
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        <Stat label="Requirements" value={brd.requirements.length} tone="text-slate-900" />
        <Stat label="Quotes verified" value={result.verifiedCount} tone="text-emerald-600" />
        <Stat label="Conflicts" value={brd.conflicts.length} tone="text-rose-600" />
        <Stat label="Open questions" value={brd.openQuestions.length} tone="text-indigo-600" />
      </div>

      <Card title="Executive summary">
        <p className="text-slate-700">{brd.executiveSummary}</p>
        <div className="mt-6 grid gap-6 md:grid-cols-3">
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Objectives</h3>
            <BulletList items={brd.objectives} />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">In scope</h3>
            <BulletList items={brd.inScope} />
          </div>
          <div>
            <h3 className="mb-2 text-sm font-semibold text-slate-900">Out of scope</h3>
            <BulletList items={brd.outOfScope} />
          </div>
        </div>
      </Card>

      <Card title="Clarify without a meeting" aside={<span className="text-xs text-slate-500">One message per stakeholder</span>}>
        <QuestionsPanel brd={brd} />
      </Card>

      {brd.conflicts.length > 0 && (
        <Card title="Conflicts to resolve">
          <ul className="space-y-3">
            {brd.conflicts.map((c) => (
              <li key={c.id} className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">
                <span className="font-mono text-xs">{c.id}</span> {c.description}
                <div className="mt-1 text-xs text-rose-700">{c.stakeholders.join(" vs ")}</div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card title="Requirements" aside={<span className="text-xs text-slate-500">Click a row for the source quote</span>}>
        <RequirementsTable requirements={brd.requirements} />
      </Card>

      <div className="grid gap-6 md:grid-cols-2">
        <Card title="Stakeholders">
          <ul className="space-y-1 text-sm">
            {brd.stakeholders.map((s) => (
              <li key={s.name}>
                <span className="font-medium text-slate-900">{s.name}</span> <span className="text-slate-500">· {s.role}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Assumptions">
          <BulletList items={brd.assumptions} />
        </Card>
      </div>
    </div>
  );
}
