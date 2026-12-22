import { useState, type ReactNode } from "react";
import type { Project } from "../types";
import { RequirementsTable } from "./RequirementsTable";
import { ClarifyPanel } from "./ClarifyPanel";
import { BrdEditor } from "./BrdEditor";
import { buttonPrimary, buttonSecondary } from "./Brand";
import { downloadFile, toMarkdown } from "../lib/markdown";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "long", year: "numeric" });

function Section({ number, title, children }: { number: number; title: string; children: ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <h3 className="flex items-baseline gap-3 font-serif text-[22px] font-semibold text-ink">
        <span className="tabular w-7 shrink-0 text-muted">{number}</span>
        {title}
      </h3>
      <div className="mt-3 sm:pl-10">{children}</div>
    </section>
  );
}

function Prose({ items, empty = "None recorded." }: { items: string[]; empty?: string }) {
  if (!items.length) return <p className="font-serif text-muted">{empty}</p>;
  return (
    <ul className="list-disc space-y-1.5 pl-5 font-serif text-[16px] leading-relaxed text-ink marker:text-muted">
      {items.map((item) => (
        <li key={item}>{item}</li>
      ))}
    </ul>
  );
}

function Fact({ label, value, tone = "text-ink" }: { label: string; value: ReactNode; tone?: string }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className={`tabular text-sm font-semibold ${tone}`}>{value}</dd>
    </div>
  );
}

export function BrdView({ project, onChange }: { project: Project; onChange: (project: Project) => void }) {
  const [editing, setEditing] = useState(false);
  const current = project.versions[project.versions.length - 1];
  const { brd } = current;
  const status = brd.openQuestions.length ? "Awaiting stakeholder answers" : "Ready for sign-off";

  const exportMarkdown = () => {
    const slug = brd.projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brd";
    downloadFile(`${slug}-brd-v${current.version}.md`, toMarkdown(brd, current.version));
  };

  const exportHref = (format: "pdf" | "docx") => `/api/projects/${project.id}/export/${format}?version=${current.version}`;

  if (editing) {
    return (
      <div className="mx-auto max-w-4xl">
        <BrdEditor
          project={project}
          onCancel={() => setEditing(false)}
          onSaved={(saved) => {
            onChange(saved);
            setEditing(false);
            window.scrollTo({ top: 0 });
          }}
        />
      </div>
    );
  }

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[minmax(0,1fr)_380px]">
      <article className="rounded-sm border border-rule bg-white px-6 py-8 shadow-[0_1px_0_#d5dce5,0_12px_32px_-20px_rgba(20,33,61,0.35)] sm:px-12 sm:py-12">
        <header className="border-b-2 border-ink pb-6">
          <p className="text-sm font-medium text-ink-soft">Business Requirements Document</p>
          <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight text-ink sm:text-[38px]">{brd.projectName}</h1>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-sm sm:grid-cols-4">
            <div>
              <dt className="text-muted">Version</dt>
              <dd className="tabular font-semibold">{current.version}</dd>
            </div>
            <div>
              <dt className="text-muted">Updated</dt>
              <dd className="font-semibold">{formatDate(current.createdAt)}</dd>
            </div>
            <div className="col-span-2">
              <dt className="text-muted">Status</dt>
              <dd className={`font-semibold ${brd.openQuestions.length ? "text-attention" : "text-approve"}`}>{status}</dd>
            </div>
          </dl>
        </header>

        {current.changeSummary.length > 0 && (
          <aside className="mt-8 border-l-4 border-approve bg-approve-soft px-5 py-4">
            <h2 className="text-sm font-semibold text-approve">Changes in version {current.version}</h2>
            <ul className="mt-2 space-y-1 text-sm leading-relaxed text-ink">
              {current.changeSummary.map((change) => (
                <li key={change}>{change}</li>
              ))}
            </ul>
          </aside>
        )}

        <div className="mt-10">
          <Section number={1} title="Executive summary">
            <p className="max-w-[68ch] font-serif text-[17px] leading-[1.7] text-ink">{brd.executiveSummary}</p>
          </Section>

          <Section number={2} title="Objectives">
            <Prose items={brd.objectives} />
          </Section>

          <Section number={3} title="Scope">
            <div className="grid gap-6 sm:grid-cols-2">
              <div>
                <h4 className="mb-2 text-sm font-semibold text-ink-soft">In scope</h4>
                <Prose items={brd.inScope} />
              </div>
              <div>
                <h4 className="mb-2 text-sm font-semibold text-ink-soft">Out of scope</h4>
                <Prose items={brd.outOfScope} />
              </div>
            </div>
          </Section>

          <Section number={4} title="Stakeholders">
            <table className="w-full text-left text-[15px]">
              <tbody className="divide-y divide-rule border-y border-rule">
                {brd.stakeholders.map((s) => (
                  <tr key={s.name}>
                    <td className="py-2.5 pr-4 font-medium text-ink">{s.name}</td>
                    <td className="py-2.5 text-ink-soft">{s.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Section>

          <Section number={5} title="Requirements">
            <RequirementsTable requirements={brd.requirements} />
          </Section>

          <Section number={6} title="Assumptions">
            <Prose items={brd.assumptions} />
          </Section>

          <Section number={7} title="Conflicts to resolve">
            {brd.conflicts.length ? (
              <ul className="space-y-3">
                {brd.conflicts.map((c) => (
                  <li key={c.id} className="border-l-2 border-conflict pl-4">
                    <p className="font-serif text-[16px] leading-relaxed text-ink">{c.description}</p>
                    <p className="mt-1 text-sm text-muted">
                      {c.id}, between {c.stakeholders.join(" and ")}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-serif text-approve">No outstanding conflicts.</p>
            )}
          </Section>

          <Section number={8} title="Open questions">
            {brd.openQuestions.length ? (
              <ul className="space-y-3">
                {brd.openQuestions.map((q) => (
                  <li key={q.id} className="border-l-2 border-attention pl-4">
                    <p className="font-serif text-[16px] leading-relaxed text-ink">{q.question}</p>
                    <p className="mt-1 text-sm text-muted">
                      {q.id}, for {q.askStakeholder}
                    </p>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="font-serif text-approve">Every question has been answered.</p>
            )}
          </Section>
        </div>
      </article>

      <aside className="space-y-6 lg:sticky lg:top-6">
        <section className="rounded-md border border-rule bg-white px-5 py-4">
          <h2 className="text-sm font-semibold text-ink">This draft</h2>
          <dl className="mt-1 divide-y divide-rule">
            <Fact label="Requirements" value={brd.requirements.length} />
            <Fact
              label="Quotes verified"
              value={`${current.verifiedCount} of ${brd.requirements.filter((r) => !r.addedBy).length}`}
              tone={current.unverifiedCount ? "text-attention" : "text-approve"}
            />
            <Fact label="Conflicts" value={brd.conflicts.length} tone={brd.conflicts.length ? "text-conflict" : "text-approve"} />
            <Fact label="Open questions" value={brd.openQuestions.length} tone={brd.openQuestions.length ? "text-attention" : "text-approve"} />
          </dl>
          <p className="mt-3 text-xs text-muted">
            {project.provider === "demo"
              ? "Demo draft, prepared from the sample meeting without calling an AI."
              : `Drafted with ${project.provider === "gemini" ? "Google Gemini" : "Claude"}.`}
          </p>
          <button type="button" onClick={() => setEditing(true)} className={`${buttonPrimary} mt-4 w-full`}>
            Edit BRD
          </button>
          <div className="mt-2 grid grid-cols-3 gap-2">
            <a href={exportHref("pdf")} className={buttonSecondary}>
              PDF
            </a>
            <a href={exportHref("docx")} className={buttonSecondary}>
              Word
            </a>
            <button type="button" onClick={exportMarkdown} className={buttonSecondary}>
              Markdown
            </button>
          </div>
        </section>

        <ClarifyPanel project={project} onChange={onChange} />
      </aside>
    </div>
  );
}
