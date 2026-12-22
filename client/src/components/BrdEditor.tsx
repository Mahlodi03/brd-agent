import { useState, type ReactNode } from "react";
import type { BrdDraft, Priority, Project, Requirement, RequirementType } from "../types";
import { api } from "../lib/api";
import { buttonPrimary, buttonSecondary, field } from "./Brand";

const priorities: { value: Priority; label: string }[] = [
  { value: "must", label: "Must" },
  { value: "should", label: "Should" },
  { value: "could", label: "Could" },
  { value: "wont", label: "Won't" }
];

const types: { value: RequirementType; label: string }[] = [
  { value: "functional", label: "Functional" },
  { value: "non-functional", label: "Non-functional" },
  { value: "business-rule", label: "Business rule" },
  { value: "constraint", label: "Constraint" }
];

const toLines = (items: string[]) => items.join("\n");
const fromLines = (text: string) => text.split("\n").map((line) => line.trim()).filter(Boolean);

function nextId(requirements: Requirement[]) {
  const highest = requirements.reduce((max, r) => Math.max(max, Number(r.id.replace(/\D/g, "")) || 0), 0);
  return `BR-${String(highest + 1).padStart(3, "0")}`;
}

function Block({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="mt-10 first:mt-0">
      <h3 className="font-serif text-[22px] font-semibold text-ink">{title}</h3>
      {hint && <p className="mt-1 text-sm text-muted">{hint}</p>}
      <div className="mt-3">{children}</div>
    </section>
  );
}

function ListField({ label, value, onChange }: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="block">
      <span className="text-sm font-semibold text-ink-soft">{label}</span>
      <textarea value={value} onChange={(e) => onChange(e.target.value)} rows={Math.max(3, value.split("\n").length + 1)} className={`${field} mt-1 font-serif leading-relaxed`} />
    </label>
  );
}

interface Props {
  project: Project;
  onSaved: (project: Project) => void;
  onCancel: () => void;
}

export function BrdEditor({ project, onSaved, onCancel }: Props) {
  const [baseVersion] = useState(project.versions[project.versions.length - 1].version);
  const original = project.versions[project.versions.length - 1].brd;
  const [brd, setBrd] = useState<BrdDraft>(() => structuredClone(original));
  const [lists, setLists] = useState({
    objectives: toLines(original.objectives),
    inScope: toLines(original.inScope),
    outOfScope: toLines(original.outOfScope),
    assumptions: toLines(original.assumptions)
  });
  const [criteria, setCriteria] = useState<Record<string, string>>(() =>
    Object.fromEntries(original.requirements.map((r) => [r.id, toLines(r.acceptanceCriteria)]))
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const updateRequirement = (id: string, patch: Partial<Requirement>) =>
    setBrd({ ...brd, requirements: brd.requirements.map((r) => (r.id === id ? { ...r, ...patch } : r)) });

  const addRequirement = () => {
    const id = nextId(brd.requirements);
    setBrd({
      ...brd,
      requirements: [
        ...brd.requirements,
        { id, type: "functional", title: "", description: "", priority: "should", acceptanceCriteria: [], owner: "", sourceQuote: "" }
      ]
    });
    setCriteria({ ...criteria, [id]: "" });
    setTimeout(() => document.getElementById(`edit-${id}`)?.focus(), 0);
  };

  const removeRequirement = (id: string) => setBrd({ ...brd, requirements: brd.requirements.filter((r) => r.id !== id) });

  const save = async () => {
    setSaving(true);
    setError(null);
    const edited: BrdDraft = {
      ...brd,
      objectives: fromLines(lists.objectives),
      inScope: fromLines(lists.inScope),
      outOfScope: fromLines(lists.outOfScope),
      assumptions: fromLines(lists.assumptions),
      requirements: brd.requirements.map((r) => ({ ...r, acceptanceCriteria: fromLines(criteria[r.id] ?? "") }))
    };
    try {
      onSaved(await api.saveBrd(project.id, edited, baseVersion));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The changes couldn't be saved.");
      setSaving(false);
    }
  };

  const actions = (
    <div className="flex flex-wrap items-center gap-3">
      <button type="button" onClick={save} disabled={saving} className={buttonPrimary}>
        {saving ? "Saving..." : `Save as version ${project.versions.length + 1}`}
      </button>
      <button type="button" onClick={onCancel} disabled={saving} className={buttonSecondary}>
        Cancel
      </button>
      {error && (
        <p role="alert" className="text-sm text-conflict">
          {error}
        </p>
      )}
    </div>
  );

  return (
    <article className="rounded-sm border-2 border-ink bg-white px-6 py-8 sm:px-12 sm:py-10">
      <header className="border-b border-rule pb-6">
        <p className="text-sm font-medium text-ink-soft">Editing {brd.projectName}</p>
        <p className="mt-1 max-w-[62ch] text-sm leading-relaxed text-muted">
          Saving creates a new version and lists your changes, so the earlier version stays on record. Requirements you add are marked as
          added by you instead of quoted from the meeting.
        </p>
        <div className="mt-5">{actions}</div>
      </header>

      <div className="mt-8">
        <Block title="Executive summary">
          <textarea
            value={brd.executiveSummary}
            onChange={(e) => setBrd({ ...brd, executiveSummary: e.target.value })}
            rows={5}
            className={`${field} font-serif text-[16px] leading-relaxed`}
          />
        </Block>

        <Block title="Objectives and scope" hint="One item per line.">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <ListField label="Objectives" value={lists.objectives} onChange={(v) => setLists({ ...lists, objectives: v })} />
            </div>
            <ListField label="In scope" value={lists.inScope} onChange={(v) => setLists({ ...lists, inScope: v })} />
            <ListField label="Out of scope" value={lists.outOfScope} onChange={(v) => setLists({ ...lists, outOfScope: v })} />
          </div>
        </Block>

        <Block title="Requirements">
          <datalist id="stakeholder-names">
            {brd.stakeholders.map((s) => (
              <option key={s.name} value={s.name} />
            ))}
          </datalist>
          <ol className="space-y-4">
            {brd.requirements.map((r) => (
              <li key={r.id} className="rounded-md border border-rule p-4">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="tabular font-semibold text-ink">{r.id}</span>
                  <select
                    value={r.priority}
                    onChange={(e) => updateRequirement(r.id, { priority: e.target.value as Priority })}
                    aria-label={`${r.id} priority`}
                    className={`${field} w-auto py-1.5 text-sm`}
                  >
                    {priorities.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                  <select
                    value={r.type}
                    onChange={(e) => updateRequirement(r.id, { type: e.target.value as RequirementType })}
                    aria-label={`${r.id} type`}
                    className={`${field} w-auto py-1.5 text-sm`}
                  >
                    {types.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                  <button type="button" onClick={() => removeRequirement(r.id)} className="ml-auto text-sm font-semibold text-conflict hover:underline">
                    Remove
                  </button>
                </div>

                <input
                  id={`edit-${r.id}`}
                  value={r.title}
                  onChange={(e) => updateRequirement(r.id, { title: e.target.value })}
                  placeholder="Short title"
                  aria-label={`${r.id} title`}
                  className={`${field} mt-3 font-semibold`}
                />
                <textarea
                  value={r.description}
                  onChange={(e) => updateRequirement(r.id, { description: e.target.value })}
                  placeholder="The system shall..."
                  aria-label={`${r.id} description`}
                  rows={2}
                  className={`${field} mt-2 font-serif leading-relaxed`}
                />
                <label className="mt-2 block">
                  <span className="text-sm text-ink-soft">Acceptance criteria, one per line</span>
                  <textarea
                    value={criteria[r.id] ?? ""}
                    onChange={(e) => setCriteria({ ...criteria, [r.id]: e.target.value })}
                    rows={Math.max(2, (criteria[r.id] ?? "").split("\n").length + 1)}
                    className={`${field} mt-1 font-serif leading-relaxed`}
                  />
                </label>
                <div className="mt-2 grid gap-2 sm:grid-cols-[minmax(0,240px)_1fr] sm:items-center">
                  <input
                    value={r.owner}
                    onChange={(e) => updateRequirement(r.id, { owner: e.target.value })}
                    list="stakeholder-names"
                    placeholder="Owner"
                    aria-label={`${r.id} owner`}
                    className={`${field} text-sm`}
                  />
                  <p className="text-xs text-muted">
                    {r.addedBy || !original.requirements.some((o) => o.id === r.id) ? "Added by hand" : `Quoted from the meeting: “${r.sourceQuote}”`}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          <button type="button" onClick={addRequirement} className={`${buttonSecondary} mt-4`}>
            Add a requirement
          </button>
        </Block>

        <Block title="Assumptions" hint="One per line.">
          <ListField label="Assumptions" value={lists.assumptions} onChange={(v) => setLists({ ...lists, assumptions: v })} />
        </Block>

        {original.conflicts.length > 0 && (
          <Block title="Conflicts" hint="Untick a conflict once it's settled outside the app.">
            <ul className="space-y-2">
              {original.conflicts.map((c) => {
                const open = brd.conflicts.some((x) => x.id === c.id);
                return (
                  <li key={c.id}>
                    <label className="flex items-start gap-3 text-[15px]">
                      <input
                        type="checkbox"
                        checked={open}
                        onChange={() => setBrd({ ...brd, conflicts: open ? brd.conflicts.filter((x) => x.id !== c.id) : [...brd.conflicts, c] })}
                        className="mt-1 h-4 w-4 accent-ink"
                      />
                      <span className={open ? "text-ink" : "text-muted line-through"}>{c.description}</span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </Block>
        )}

        {original.openQuestions.length > 0 && (
          <Block title="Open questions" hint="Untick a question that no longer needs an answer.">
            <ul className="space-y-2">
              {original.openQuestions.map((q) => {
                const open = brd.openQuestions.some((x) => x.id === q.id);
                return (
                  <li key={q.id}>
                    <label className="flex items-start gap-3 text-[15px]">
                      <input
                        type="checkbox"
                        checked={open}
                        onChange={() =>
                          setBrd({ ...brd, openQuestions: open ? brd.openQuestions.filter((x) => x.id !== q.id) : [...brd.openQuestions, q] })
                        }
                        className="mt-1 h-4 w-4 accent-ink"
                      />
                      <span className={open ? "text-ink" : "text-muted line-through"}>
                        {q.question} <span className="text-sm text-muted">({q.askStakeholder})</span>
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </Block>
        )}
      </div>

      <footer className="mt-10 border-t border-rule pt-6">{actions}</footer>
    </article>
  );
}
