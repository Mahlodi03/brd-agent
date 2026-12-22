import type { BrdDraft, Requirement } from "./types.js";

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

const priorityName: Record<string, string> = { must: "Must", should: "Should", could: "Could", wont: "Won't" };

const requirementFields: { key: keyof Requirement; label: string }[] = [
  { key: "title", label: "title" },
  { key: "description", label: "description" },
  { key: "type", label: "type" },
  { key: "priority", label: "priority" },
  { key: "acceptanceCriteria", label: "acceptance criteria" },
  { key: "owner", label: "owner" }
];

const sections: { key: keyof BrdDraft; label: string }[] = [
  { key: "executiveSummary", label: "executive summary" },
  { key: "objectives", label: "objectives" },
  { key: "inScope", label: "in-scope list" },
  { key: "outOfScope", label: "out-of-scope list" },
  { key: "stakeholders", label: "stakeholders" },
  { key: "assumptions", label: "assumptions" }
];

export function describeEdits(before: BrdDraft, after: BrdDraft, editor: string): string[] {
  const changes: string[] = [];

  for (const { key, label } of sections) {
    if (!same(before[key], after[key])) changes.push(`Updated the ${label}`);
  }

  const oldRequirements = new Map(before.requirements.map((r) => [r.id, r]));
  const newRequirements = new Map(after.requirements.map((r) => [r.id, r]));

  for (const requirement of after.requirements) {
    const previous = oldRequirements.get(requirement.id);
    if (!previous) {
      changes.push(`${requirement.id}: added "${requirement.title}"`);
      continue;
    }
    const changed = requirementFields.filter(({ key }) => !same(previous[key], requirement[key]));
    if (!changed.length) continue;
    const priority = changed.find((c) => c.key === "priority");
    const details = changed.map(({ key, label }) =>
      key === "priority" && priority ? `priority from ${priorityName[previous.priority]} to ${priorityName[requirement.priority]}` : label
    );
    changes.push(`${requirement.id}: changed ${details.join(", ")}`);
  }

  for (const requirement of before.requirements) {
    if (!newRequirements.has(requirement.id)) changes.push(`${requirement.id}: removed "${requirement.title}"`);
  }

  for (const conflict of before.conflicts) {
    if (!after.conflicts.some((c) => c.id === conflict.id)) changes.push(`${conflict.id}: marked as resolved`);
  }

  for (const question of before.openQuestions) {
    if (!after.openQuestions.some((q) => q.id === question.id)) changes.push(`${question.id}: removed`);
  }

  return changes.map((change) => `${change} (edited by ${editor})`);
}

export function cleanEdit(before: BrdDraft, edited: BrdDraft, editor: string): BrdDraft {
  const originals = new Map(before.requirements.map((r) => [r.id, r]));
  const knownConflicts = new Set(before.conflicts.map((c) => c.id));
  const knownQuestions = new Set(before.openQuestions.map((q) => q.id));
  const list = (items: unknown) => (Array.isArray(items) ? items.map(String).map((i) => i.trim()).filter(Boolean) : []);

  return {
    ...before,
    executiveSummary: String(edited.executiveSummary ?? "").trim(),
    objectives: list(edited.objectives),
    inScope: list(edited.inScope),
    outOfScope: list(edited.outOfScope),
    assumptions: list(edited.assumptions),
    stakeholders: Array.isArray(edited.stakeholders) ? edited.stakeholders : before.stakeholders,
    requirements: (Array.isArray(edited.requirements) ? edited.requirements : []).map((r) => {
      const original = originals.get(r.id);
      return {
        id: String(r.id),
        type: r.type,
        title: String(r.title ?? "").trim(),
        description: String(r.description ?? "").trim(),
        priority: r.priority,
        acceptanceCriteria: list(r.acceptanceCriteria),
        owner: String(r.owner ?? "").trim(),
        sourceQuote: original ? original.sourceQuote : "",
        ...(original?.addedBy ? { addedBy: original.addedBy } : original ? {} : { addedBy: editor })
      };
    }),
    conflicts: (Array.isArray(edited.conflicts) ? edited.conflicts : []).filter((c) => knownConflicts.has(c.id)),
    openQuestions: (Array.isArray(edited.openQuestions) ? edited.openQuestions : []).filter((q) => knownQuestions.has(q.id))
  };
}
