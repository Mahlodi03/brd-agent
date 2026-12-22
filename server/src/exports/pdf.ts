import path from "node:path";
import { createRequire } from "node:module";
import pdfmake from "pdfmake";
import type { Content } from "pdfmake";
import type { BrdVersion } from "../types.js";
import { documentMeta, priorityLabel, typeLabel } from "./shared.js";

const require = createRequire(import.meta.url);
const fontDir = path.join(path.dirname(require.resolve("pdfmake/package.json")), "fonts", "Roboto");

pdfmake.setUrlAccessPolicy(() => false);
pdfmake.setLocalAccessPolicy((file) => path.resolve(file).startsWith(fontDir));

pdfmake.addFonts({
  Roboto: {
    normal: path.join(fontDir, "Roboto-Regular.ttf"),
    bold: path.join(fontDir, "Roboto-Medium.ttf"),
    italics: path.join(fontDir, "Roboto-Italic.ttf"),
    bolditalics: path.join(fontDir, "Roboto-MediumItalic.ttf")
  }
});

type DocumentDefinition = Parameters<typeof pdfmake.createPdf>[0];

const accent = "#3730a3";
const muted = "#64748b";

const bullets = (items: string[]): Content =>
  items.length ? { ul: items, margin: [0, 2, 0, 8] } : { text: "None recorded.", color: muted, margin: [0, 2, 0, 8] };

const heading = (text: string): Content => ({ text, style: "h2" });

const table = (headers: string[], rows: string[][], widths: (string | number)[]): Content => ({
  table: {
    headerRows: 1,
    widths,
    body: [headers.map((h) => ({ text: h, style: "th" })), ...rows.map((r) => r.map((c) => ({ text: c, fontSize: 9.5 })))]
  },
  layout: {
    hLineColor: () => "#e2e8f0",
    vLineColor: () => "#e2e8f0",
    fillColor: (row: number) => (row === 0 ? "#eef2ff" : null),
    paddingTop: () => 4,
    paddingBottom: () => 4
  },
  margin: [0, 4, 0, 10]
});

export async function toPdf(version: BrdVersion): Promise<Buffer> {
  const { brd } = version;
  const meta = documentMeta(version);

  const requirements: Content[] = brd.requirements.map((r, i) => ({
    stack: [
      ...(i === 0 ? [heading("5. Requirements")] : []),
      { text: `${r.id}  ${r.title}`, style: "h3" },
      { text: `${typeLabel[r.type]} · ${priorityLabel[r.priority]} · Owner: ${r.owner}`, color: muted, fontSize: 9.5 },
      { text: r.description, margin: [0, 4, 0, 4] },
      { text: "Acceptance criteria", bold: true, fontSize: 10 },
      bullets(r.acceptanceCriteria),
      {
        text: r.addedBy
          ? `Added by ${r.addedBy}`
          : [`Source: “${r.sourceQuote}”`, r.verified ? "" : "  (not found in sources; check manually)"],
        italics: true,
        color: muted,
        fontSize: 9.5,
        margin: [0, 0, 0, 12]
      }
    ],
    unbreakable: true
  }));

  const definition: DocumentDefinition = {
    info: { title: meta.title },
    pageSize: "A4",
    pageMargins: [50, 56, 50, 56],
    defaultStyle: { font: "Roboto", fontSize: 10.5, lineHeight: 1.25, color: "#1e293b" },
    styles: {
      title: { fontSize: 20, bold: true, color: "#0f172a" },
      subtitle: { fontSize: 10, color: muted, margin: [0, 4, 0, 16] },
      h2: { fontSize: 14, bold: true, color: accent, margin: [0, 14, 0, 6] },
      h3: { fontSize: 11.5, bold: true, color: "#0f172a" },
      th: { bold: true, fontSize: 9.5, color: "#312e81" }
    },
    footer: (page: number, pages: number) => ({ text: `${brd.projectName} · Page ${page} of ${pages}`, alignment: "center", fontSize: 8.5, color: muted }),
    content: [
      { text: meta.title, style: "title" },
      { text: meta.subtitle, style: "subtitle" },
      heading("1. Executive summary"),
      { text: brd.executiveSummary },
      heading("2. Objectives"),
      bullets(brd.objectives),
      heading("3. Scope"),
      {
        columns: [
          { stack: [{ text: "In scope", bold: true }, bullets(brd.inScope)] },
          { stack: [{ text: "Out of scope", bold: true }, bullets(brd.outOfScope)] }
        ],
        columnGap: 20
      },
      heading("4. Stakeholders"),
      table(["Name", "Role"], brd.stakeholders.map((s) => [s.name, s.role]), ["40%", "*"]),
      ...(requirements.length ? requirements : [heading("5. Requirements"), { text: "None recorded.", color: muted }]),
      heading("6. Assumptions"),
      bullets(brd.assumptions),
      heading("7. Conflicts to resolve"),
      brd.conflicts.length
        ? table(["ID", "Conflict", "Stakeholders"], brd.conflicts.map((c) => [c.id, c.description, c.stakeholders.join(", ")]), [40, "*", 120])
        : { text: "None outstanding.", color: muted },
      heading("8. Open questions"),
      brd.openQuestions.length
        ? table(["ID", "Question", "Ask"], brd.openQuestions.map((q) => [q.id, q.question, q.askStakeholder]), [40, "*", 110])
        : { text: "None outstanding.", color: muted },
      heading("9. Traceability matrix"),
      table(
        ["ID", "Requirement", "Priority", "Owner", "Verified"],
        brd.requirements.map((r) => [r.id, r.title, priorityLabel[r.priority], r.owner, r.addedBy ? "Added by BA" : r.verified ? "Yes" : "No"]),
        [45, "*", 70, 95, 45]
      )
    ]
  };

  return pdfmake.createPdf(definition).getBuffer();
}
