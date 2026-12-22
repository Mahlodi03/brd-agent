import { test } from "node:test";
import assert from "node:assert/strict";
import { demoBrd, demoMerge, demoReply } from "../src/demo.js";
import type { Answer } from "../src/types.js";

const thandiQuestions = demoBrd.openQuestions.filter((q) => q.askStakeholder === "Thandi Mokoena");

const answer = (questionId: string, text: string): Answer => ({
  questionId,
  stakeholder: "Thandi Mokoena",
  question: "",
  answer: text,
  source: "link",
  receivedAt: new Date().toISOString(),
  merged: false
});

test("matches a numbered reply to questions in order", () => {
  const mapped = demoReply(thandiQuestions, "1. Reduced scope in December\n2. Expire after 12 months");
  assert.deepEqual(mapped, [
    { questionId: thandiQuestions[0].id, answer: "Reduced scope in December" },
    { questionId: thandiQuestions[1].id, answer: "Expire after 12 months" }
  ]);
});

test("treats an unnumbered reply as the answer to the first question", () => {
  const mapped = demoReply(thandiQuestions, "Let's do February.");
  assert.deepEqual(mapped, [{ questionId: thandiQuestions[0].id, answer: "Let's do February." }]);
});

test("merging closes the answered question and resolves its conflict", () => {
  const conflictQuestion = demoBrd.openQuestions.find((q) => q.id === "Q-003")!;
  const { brd, changeSummary } = demoMerge(demoBrd, [answer(conflictQuestion.id, "Expire after 12 months.")]);

  assert.ok(!brd.openQuestions.some((q) => q.id === "Q-003"));
  assert.ok(!brd.conflicts.some((c) => c.id === "C-002"));
  assert.ok(brd.requirements.find((r) => r.id === "BR-012")!.acceptanceCriteria.some((c) => c.includes("Expire after 12 months.")));
  assert.ok(changeSummary.some((line) => line.startsWith("C-002")));
});

test("merging never changes the original BRD", () => {
  const before = JSON.stringify(demoBrd);
  demoMerge(demoBrd, [answer("Q-002", "February.")]);
  assert.equal(JSON.stringify(demoBrd), before);
});
