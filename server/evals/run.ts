import "dotenv/config";
import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { activeProvider, extractBrd } from "../src/agent.js";
import { verifyQuotes } from "../src/verify.js";
import type { BrdDraft } from "../src/types.js";

interface Expectation {
  label: string;
  mustMention: string[];
}

interface EvalCase {
  name: string;
  transcript: string;
  requirements: Expectation[];
  conflicts: Expectation[];
  outOfScope: Expectation[];
}

const here = path.dirname(fileURLToPath(import.meta.url));
const casesDir = path.join(here, "cases");
const passMark = { requirements: 0.8, quotes: 0.9, conflicts: 0.5 };

const mentions = (text: string, expectation: Expectation) =>
  expectation.mustMention.every((group) => group.split("|").some((word) => text.includes(word.toLowerCase())));

const requirementText = (brd: BrdDraft) =>
  brd.requirements.map((r) => [r.title, r.description, ...r.acceptanceCriteria].join(" ").toLowerCase());

const percent = (value: number) => `${Math.round(value * 100)}%`;

async function runCase(file: string) {
  const spec = JSON.parse(await readFile(path.join(casesDir, file), "utf8")) as EvalCase;
  const transcript = await readFile(path.resolve(casesDir, spec.transcript), "utf8");

  const started = Date.now();
  const draft = await extractBrd(activeProvider(), transcript, spec.name);
  const seconds = (Date.now() - started) / 1000;
  const { brd, verifiedCount } = verifyQuotes(draft, transcript);

  const texts = requirementText(brd);
  const conflictTexts = brd.conflicts.map((c) => c.description.toLowerCase());
  const outOfScopeText = brd.outOfScope.join(" ").toLowerCase();

  const missed = spec.requirements.filter((e) => !texts.some((t) => mentions(t, e)));
  const conflictsMissed = spec.conflicts.filter((e) => !conflictTexts.some((t) => mentions(t, e)));
  const scopeMissed = spec.outOfScope.filter((e) => !mentions(outOfScopeText, e));
  const scopeLeaked = spec.outOfScope.filter((e) => texts.some((t) => mentions(t, e)));

  const scores = {
    requirements: 1 - missed.length / spec.requirements.length,
    quotes: brd.requirements.length ? verifiedCount / brd.requirements.length : 0,
    conflicts: spec.conflicts.length ? 1 - conflictsMissed.length / spec.conflicts.length : 1
  };
  const passed =
    scores.requirements >= passMark.requirements && scores.quotes >= passMark.quotes && scores.conflicts >= passMark.conflicts && !scopeLeaked.length;

  return {
    case: spec.name,
    passed,
    seconds,
    found: brd.requirements.length,
    expected: spec.requirements.length,
    scores,
    missed: missed.map((m) => m.label),
    conflictsMissed: conflictsMissed.map((m) => m.label),
    outOfScopeMissed: scopeMissed.map((m) => m.label),
    outOfScopeLeaked: scopeLeaked.map((m) => m.label)
  };
}

async function main() {
  const provider = activeProvider();
  const only = process.argv[2];
  const files = (await readdir(casesDir)).filter((f) => f.endsWith(".json") && (!only || f.includes(only)));

  console.log(`\nOneMeeting eval: ${files.length} meeting${files.length === 1 ? "" : "s"}, provider: ${provider}`);
  if (provider === "demo") {
    console.log("No API key found, so every case gets the prepared coffee shop BRD. Add GEMINI_API_KEY to server/.env to test the real AI.\n");
  }

  const results = [];
  for (const file of files) {
    try {
      results.push(await runCase(file));
    } catch (error) {
      results.push({ case: file, passed: false, error: error instanceof Error ? error.message : String(error) });
    }
  }

  console.table(
    results.map((r) =>
      "scores" in r
        ? {
            meeting: r.case,
            result: r.passed ? "PASS" : "FAIL",
            "requirements found": `${percent(r.scores.requirements)} (${r.expected - r.missed.length}/${r.expected})`,
            "quotes verified": percent(r.scores.quotes),
            "conflicts found": percent(r.scores.conflicts),
            seconds: r.seconds.toFixed(1)
          }
        : { meeting: r.case, result: "ERROR" }
    )
  );

  for (const r of results) {
    if ("error" in r) console.log(`\n${r.case}: ${r.error}`);
    else if (r.missed.length || r.conflictsMissed.length || r.outOfScopeLeaked.length || r.outOfScopeMissed.length) {
      console.log(`\n${r.case}`);
      if (r.missed.length) console.log(`  Missed requirements: ${r.missed.join("; ")}`);
      if (r.conflictsMissed.length) console.log(`  Missed conflicts: ${r.conflictsMissed.join("; ")}`);
      if (r.outOfScopeLeaked.length) console.log(`  Out-of-scope items wrongly listed as requirements: ${r.outOfScopeLeaked.join("; ")}`);
      if (r.outOfScopeMissed.length) console.log(`  Not recorded as out of scope: ${r.outOfScopeMissed.join("; ")}`);
    }
  }

  const passedCount = results.filter((r) => r.passed).length;
  console.log(`\n${passedCount} of ${results.length} meetings passed. Pass marks: requirements ${percent(passMark.requirements)}, quotes ${percent(passMark.quotes)}, conflicts ${percent(passMark.conflicts)}, nothing out of scope listed as a requirement.\n`);

  const resultsDir = path.join(here, "results");
  await mkdir(resultsDir, { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  await writeFile(path.join(resultsDir, `${stamp}-${provider}.json`), JSON.stringify({ provider, ranAt: new Date().toISOString(), results }, null, 2));

  process.exitCode = passedCount === results.length ? 0 : 1;
}

main();
