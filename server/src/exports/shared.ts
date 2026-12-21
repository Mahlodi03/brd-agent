import type { BrdVersion, Priority, RequirementType } from "../types.js";

export const priorityLabel: Record<Priority, string> = {
  must: "Must have",
  should: "Should have",
  could: "Could have",
  wont: "Won't have"
};

export const typeLabel: Record<RequirementType, string> = {
  functional: "Functional",
  "non-functional": "Non-functional",
  "business-rule": "Business rule",
  constraint: "Constraint"
};

export function documentMeta(version: BrdVersion) {
  return {
    title: `Business Requirements Document: ${version.brd.projectName}`,
    subtitle: `Version ${version.version} · ${new Date(version.createdAt).toISOString().slice(0, 10)} · ${
      version.brd.openQuestions.length ? "Awaiting stakeholder answers" : "Ready for sign-off"
    }`
  };
}

export function fileName(version: BrdVersion, extension: string) {
  const slug = version.brd.projectName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brd";
  return `${slug}-brd-v${version.version}.${extension}`;
}
