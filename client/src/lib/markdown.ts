import type { BrdDraft } from "../types";

const list = (items: string[]) => (items.length ? items.map((item) => `- ${item}`).join("\n") : "_None recorded._");
const cell = (text: string) => text.replace(/\|/g, "\\|").replace(/\n/g, " ");

export function toMarkdown(brd: BrdDraft, version = 1): string {
  const date = new Date().toISOString().slice(0, 10);

  const stakeholders = brd.stakeholders.map((s) => `| ${cell(s.name)} | ${cell(s.role)} |`).join("\n");

  const requirements = brd.requirements
    .map((r) =>
      [
        `### ${r.id} ${r.title}`,
        "",
        `**Type:** ${r.type} · **Priority:** ${r.priority.toUpperCase()} · **Owner:** ${r.owner}`,
        "",
        r.description,
        "",
        "**Acceptance criteria**",
        "",
        list(r.acceptanceCriteria),
        "",
        r.addedBy ? `> Added by ${r.addedBy}` : `> Source: "${r.sourceQuote}"${r.verified ? "" : " _(not found in transcript; check manually)_"}`
      ].join("\n")
    )
    .join("\n\n");

  const traceability = brd.requirements
    .map((r) => `| ${r.id} | ${cell(r.title)} | ${r.priority.toUpperCase()} | ${cell(r.owner)} | ${r.addedBy ? "Added by BA" : r.verified ? "Yes" : "No"} |`)
    .join("\n");

  const conflicts = brd.conflicts.length
    ? brd.conflicts.map((c) => `- **${c.id}** ${c.description} (${c.stakeholders.join(", ")})`).join("\n")
    : "_None recorded._";

  const questions = brd.openQuestions.length
    ? brd.openQuestions.map((q) => `- **${q.id}** → ${q.askStakeholder}: ${q.question}`).join("\n")
    : "_None._";

  return `# Business Requirements Document: ${brd.projectName}

_Version ${version}, generated ${date}. Status: ${brd.openQuestions.length ? "awaiting stakeholder answers" : "ready for sign-off"}._

## 1. Executive summary

${brd.executiveSummary}

## 2. Objectives

${list(brd.objectives)}

## 3. Scope

**In scope**

${list(brd.inScope)}

**Out of scope**

${list(brd.outOfScope)}

## 4. Stakeholders

| Name | Role |
| --- | --- |
${stakeholders}

## 5. Requirements

${requirements}

## 6. Assumptions

${list(brd.assumptions)}

## 7. Conflicts to resolve

${conflicts}

## 8. Open questions

${questions}

## 9. Traceability matrix

| ID | Requirement | Priority | Owner | Quote verified |
| --- | --- | --- | --- | --- |
${traceability}
`;
}

export function downloadFile(filename: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/markdown" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
