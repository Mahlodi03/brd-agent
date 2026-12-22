import type { BrdDraft, Requirement } from "../src/types.js";

export function requirement(overrides: Partial<Requirement> = {}): Requirement {
  return {
    id: "BR-001",
    type: "functional",
    title: "Earn points",
    description: "Customers shall earn one point per R10.",
    priority: "must",
    acceptanceCriteria: [],
    owner: "Lerato",
    sourceQuote: "customers must earn one point for every R10 they spend",
    ...overrides
  };
}

export function brd(overrides: Partial<BrdDraft> = {}): BrdDraft {
  return {
    projectName: "Test project",
    executiveSummary: "Summary.",
    objectives: ["Objective"],
    inScope: ["Points"],
    outOfScope: ["Online ordering"],
    stakeholders: [{ name: "Lerato", role: "Marketing" }],
    requirements: [requirement()],
    assumptions: [],
    conflicts: [],
    openQuestions: [],
    ...overrides
  };
}
