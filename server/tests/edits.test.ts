import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanEdit, describeEdits } from "../src/edits.js";
import { brd, requirement } from "./helpers.js";

const before = brd({
  requirements: [requirement(), requirement({ id: "BR-002", title: "Leaderboard", priority: "could" })],
  conflicts: [{ id: "C-001", description: "Launch date", stakeholders: ["A", "B"], relatedRequirementIds: [] }],
  openQuestions: [{ id: "Q-001", question: "How fast?", askStakeholder: "Sipho", reason: "vague", relatedRequirementIds: [] }]
});

test("lists priority changes in plain words", () => {
  const after = { ...before, requirements: [requirement({ priority: "could" }), before.requirements[1]] };
  assert.deepEqual(describeEdits(before, after, "Patt"), ["BR-001: changed priority from Must to Could (edited by Patt)"]);
});

test("lists added, removed and resolved items", () => {
  const after = {
    ...before,
    executiveSummary: "New summary.",
    requirements: [before.requirements[0], requirement({ id: "BR-003", title: "Card payments", sourceQuote: "" })],
    conflicts: [],
    openQuestions: []
  };
  const changes = describeEdits(before, after, "Patt");
  assert.ok(changes.includes("Updated the executive summary (edited by Patt)"));
  assert.ok(changes.includes('BR-003: added "Card payments" (edited by Patt)'));
  assert.ok(changes.includes('BR-002: removed "Leaderboard" (edited by Patt)'));
  assert.ok(changes.includes("C-001: marked as resolved (edited by Patt)"));
  assert.ok(changes.includes("Q-001: removed (edited by Patt)"));
});

test("reports nothing when nothing changed", () => {
  assert.deepEqual(describeEdits(before, structuredClone(before), "Patt"), []);
});

test("keeps the original quote even if the edit tries to change it", () => {
  const edited = structuredClone(before);
  edited.requirements[0].sourceQuote = "something the customer never said";
  assert.equal(cleanEdit(before, edited, "Patt").requirements[0].sourceQuote, before.requirements[0].sourceQuote);
});

test("marks new requirements as added by the editor", () => {
  const edited = structuredClone(before);
  edited.requirements.push(requirement({ id: "BR-003", sourceQuote: "" }));
  const cleaned = cleanEdit(before, edited, "Patt");
  assert.equal(cleaned.requirements[2].addedBy, "Patt");
  assert.equal(cleaned.requirements[0].addedBy, undefined);
});

test("ignores conflicts and questions that weren't in the BRD", () => {
  const edited = structuredClone(before);
  edited.conflicts.push({ id: "C-999", description: "Invented", stakeholders: [], relatedRequirementIds: [] });
  edited.openQuestions.push({ id: "Q-999", question: "Invented?", askStakeholder: "X", reason: "vague", relatedRequirementIds: [] });
  const cleaned = cleanEdit(before, edited, "Patt");
  assert.deepEqual(cleaned.conflicts.map((c) => c.id), ["C-001"]);
  assert.deepEqual(cleaned.openQuestions.map((q) => q.id), ["Q-001"]);
});

test("trims list items and drops empty lines", () => {
  const edited = { ...structuredClone(before), objectives: ["  Grow visits  ", "", " "] };
  assert.deepEqual(cleanEdit(before, edited, "Patt").objectives, ["Grow visits"]);
});
