import {
  AlignmentType,
  BorderStyle,
  Document,
  Footer,
  HeadingLevel,
  Packer,
  PageNumber,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType
} from "docx";
import type { BrdVersion } from "../types.js";
import { documentMeta, priorityLabel, typeLabel } from "./shared.js";

const muted = "64748B";
const border = { style: BorderStyle.SINGLE, size: 4, color: "E2E8F0" };

const text = (value: string, options: { bold?: boolean; italics?: boolean; color?: string; size?: number } = {}) =>
  new TextRun({ text: value, ...options });

const para = (value: string, options: { bold?: boolean; italics?: boolean; color?: string; spacingAfter?: number } = {}) =>
  new Paragraph({ children: [text(value, options)], spacing: { after: options.spacingAfter ?? 120 } });

const heading = (value: string, level: (typeof HeadingLevel)[keyof typeof HeadingLevel]) =>
  new Paragraph({ text: value, heading: level, spacing: { before: 240, after: 120 } });

const bullets = (items: string[]) =>
  items.length
    ? items.map((item) => new Paragraph({ text: item, bullet: { level: 0 }, spacing: { after: 60 } }))
    : [para("None recorded.", { color: muted })];

function table(headers: string[], rows: string[][], widths: number[]) {
  const cell = (value: string, header: boolean, width: number) =>
    new TableCell({
      width: { size: width, type: WidthType.PERCENTAGE },
      shading: header ? { type: ShadingType.CLEAR, fill: "EEF2FF", color: "auto" } : undefined,
      borders: { top: border, bottom: border, left: border, right: border },
      margins: { top: 60, bottom: 60, left: 100, right: 100 },
      children: [new Paragraph({ children: [text(value, { bold: header, size: 19 })] })]
    });

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ tableHeader: true, children: headers.map((h, i) => cell(h, true, widths[i])) }),
      ...rows.map((row) => new TableRow({ children: row.map((value, i) => cell(value, false, widths[i])) }))
    ]
  });
}

export async function toDocx(version: BrdVersion): Promise<Buffer> {
  const { brd } = version;
  const meta = documentMeta(version);

  const requirements = brd.requirements.flatMap((r) => [
    heading(`${r.id}  ${r.title}`, HeadingLevel.HEADING_3),
    para(`${typeLabel[r.type]} · ${priorityLabel[r.priority]} · Owner: ${r.owner}`, { color: muted, spacingAfter: 80 }),
    para(r.description),
    para("Acceptance criteria", { bold: true, spacingAfter: 60 }),
    ...bullets(r.acceptanceCriteria),
    para(r.addedBy ? `Added by ${r.addedBy}` : `Source: “${r.sourceQuote}”${r.verified ? "" : " (not found in sources; check manually)"}`, {
      italics: true,
      color: muted,
      spacingAfter: 200
    })
  ]);

  const document = new Document({
    title: meta.title,
    styles: { default: { document: { run: { font: "Calibri", size: 22 } } } },
    sections: [
      {
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  text(`${brd.projectName} · Page `, { color: muted, size: 17 }),
                  new TextRun({ children: [PageNumber.CURRENT], color: muted, size: 17 }),
                  text(" of ", { color: muted, size: 17 }),
                  new TextRun({ children: [PageNumber.TOTAL_PAGES], color: muted, size: 17 })
                ]
              })
            ]
          })
        },
        children: [
          new Paragraph({ text: meta.title, heading: HeadingLevel.TITLE }),
          para(meta.subtitle, { color: muted, spacingAfter: 240 }),
          heading("1. Executive summary", HeadingLevel.HEADING_1),
          para(brd.executiveSummary),
          heading("2. Objectives", HeadingLevel.HEADING_1),
          ...bullets(brd.objectives),
          heading("3. Scope", HeadingLevel.HEADING_1),
          para("In scope", { bold: true, spacingAfter: 60 }),
          ...bullets(brd.inScope),
          para("Out of scope", { bold: true, spacingAfter: 60 }),
          ...bullets(brd.outOfScope),
          heading("4. Stakeholders", HeadingLevel.HEADING_1),
          table(["Name", "Role"], brd.stakeholders.map((s) => [s.name, s.role]), [40, 60]),
          heading("5. Requirements", HeadingLevel.HEADING_1),
          ...requirements,
          heading("6. Assumptions", HeadingLevel.HEADING_1),
          ...bullets(brd.assumptions),
          heading("7. Conflicts to resolve", HeadingLevel.HEADING_1),
          brd.conflicts.length
            ? table(["ID", "Conflict", "Stakeholders"], brd.conflicts.map((c) => [c.id, c.description, c.stakeholders.join(", ")]), [12, 58, 30])
            : para("None outstanding.", { color: muted }),
          heading("8. Open questions", HeadingLevel.HEADING_1),
          brd.openQuestions.length
            ? table(["ID", "Question", "Ask"], brd.openQuestions.map((q) => [q.id, q.question, q.askStakeholder]), [12, 62, 26])
            : para("None outstanding.", { color: muted }),
          heading("9. Traceability matrix", HeadingLevel.HEADING_1),
          table(
            ["ID", "Requirement", "Priority", "Owner", "Verified"],
            brd.requirements.map((r) => [r.id, r.title, priorityLabel[r.priority], r.owner, r.addedBy ? "Added by BA" : r.verified ? "Yes" : "No"]),
            [12, 38, 17, 22, 11]
          )
        ]
      }
    ]
  });

  return Packer.toBuffer(document);
}
