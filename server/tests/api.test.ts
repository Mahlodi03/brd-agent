import { after, before, describe, test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";
import type { Project } from "../src/types.js";

const ownerCode = "test-owner-code";
const transcript = await readFile(new URL("../../sample/transcript.txt", import.meta.url), "utf8");

let server: Server;
let base = "";
let workdir = "";

type Client = (method: string, url: string, body?: unknown) => Promise<{ status: number; body: any; headers: Headers }>;

function client(): Client {
  let cookie = "";
  return async (method, url, body) => {
    const response = await fetch(base + url, {
      method,
      headers: { "content-type": "application/json", cookie },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const setCookie = response.headers.get("set-cookie");
    if (setCookie) cookie = setCookie.split(";")[0];
    const type = response.headers.get("content-type") ?? "";
    return { status: response.status, headers: response.headers, body: type.includes("json") ? await response.json() : await response.arrayBuffer() };
  };
}

before(async () => {
  workdir = await mkdtemp(path.join(os.tmpdir(), "onemeeting-test-"));
  process.chdir(workdir);
  process.env.APP_PASSWORD = ownerCode;
  delete process.env.MONGODB_URI;
  delete process.env.GEMINI_API_KEY;
  delete process.env.ANTHROPIC_API_KEY;
  const { default: app } = await import("../src/app.js");
  server = app.listen(0);
  await new Promise((resolve) => server.once("listening", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(async () => {
  server.close();
  await rm(workdir, { recursive: true, force: true });
});

describe("accounts", () => {
  test("blocks the dashboard until someone signs in", async () => {
    const anon = client();
    assert.deepEqual((await anon("GET", "/api/session")).body, { authRequired: true, user: null });
    assert.equal((await anon("GET", "/api/projects")).status, 401);
    assert.equal((await anon("POST", "/api/analyze", { transcript })).status, 401);
  });

  test("the owner code creates an admin and invites create members", async () => {
    const owner = client();
    const created = await owner("POST", "/api/register", { name: "Owner", email: "owner@example.com", password: "password1", inviteCode: ownerCode });
    assert.equal(created.body.role, "admin");

    const invite = (await owner("POST", "/api/invites")).body.code;
    const member = client();
    const joined = await member("POST", "/api/register", { name: "Member", email: "member@example.com", password: "password2", inviteCode: invite });
    assert.equal(joined.body.role, "member");

    const reused = await client()("POST", "/api/register", { name: "Late", email: "late@example.com", password: "password3", inviteCode: invite });
    assert.equal(reused.status, 400);
    assert.equal((await member("GET", "/api/invites")).status, 403);
  });

  test("rejects a wrong password with a clear message", async () => {
    const response = await client()("POST", "/api/login", { email: "owner@example.com", password: "wrong-password" });
    assert.equal(response.status, 401);
    assert.match(response.body.error, /don't match/);
  });
});

describe("BRD lifecycle", () => {
  const owner = client();
  const member = client();
  let project: Project;

  before(async () => {
    await owner("POST", "/api/login", { email: "owner@example.com", password: "password1" });
    await member("POST", "/api/login", { email: "member@example.com", password: "password2" });
    project = (await owner("POST", "/api/analyze", { transcript, projectName: "Loyalty" })).body;
  });

  test("drafts a BRD with every quote verified", () => {
    const first = project.versions[0];
    assert.equal(project.name, "Loyalty");
    assert.ok(first.brd.requirements.length > 0);
    assert.equal(first.verifiedCount, first.brd.requirements.length);
  });

  test("keeps each person's BRDs private", async () => {
    assert.equal((await member("GET", `/api/projects/${project.id}`)).status, 404);
    assert.equal((await member("GET", `/api/projects/${project.id}/export/pdf`)).status, 404);
    assert.deepEqual((await member("GET", "/api/projects")).body, []);
  });

  test("stakeholders answer through a public link, then answers merge into a new version", async () => {
    const link = project.links.find((l) => l.name === "Thandi Mokoena")!;
    const stakeholder = client();
    const page = (await stakeholder("GET", `/api/answer/${link.token}`)).body;
    assert.ok(page.questions.length > 0);

    const saved = await stakeholder("POST", `/api/answer/${link.token}`, { answers: [{ questionId: page.questions[0].id, answer: "Reduced scope in December." }] });
    assert.equal(saved.body.saved, 1);

    const merged: Project = (await owner("POST", `/api/projects/${project.id}/merge`)).body;
    const latest = merged.versions.at(-1)!;
    assert.equal(latest.version, 2);
    assert.ok(!latest.brd.openQuestions.some((q) => q.id === page.questions[0].id));
    assert.ok(latest.changeSummary.length > 0);
    project = merged;
  });

  test("a stakeholder can't answer someone else's questions", async () => {
    const sipho = project.links.find((l) => l.name === "Sipho Ndlovu")!;
    const thandiQuestion = project.versions.at(-1)!.brd.openQuestions.find((q) => q.askStakeholder === "Thandi Mokoena")!;
    const response = await client()("POST", `/api/answer/${sipho.token}`, { answers: [{ questionId: thandiQuestion.id, answer: "Sneaky" }] });
    assert.equal(response.status, 400);
  });

  test("hand edits create a version with a change list and reject stale saves", async () => {
    const latest = project.versions.at(-1)!;
    const edited = structuredClone(latest.brd);
    edited.requirements[0].priority = "could";
    edited.requirements.push({ ...edited.requirements[0], id: "BR-099", title: "Card payments", description: "Accept cards.", sourceQuote: "" });

    const saved: Project = (await owner("PUT", `/api/projects/${project.id}/brd`, { brd: edited, baseVersion: latest.version })).body;
    const next = saved.versions.at(-1)!;
    assert.equal(next.version, latest.version + 1);
    assert.equal(next.brd.requirements.find((r) => r.id === "BR-099")!.addedBy, "Owner");
    assert.ok(next.changeSummary.some((c) => c.includes("BR-099: added")));

    const stale = await owner("PUT", `/api/projects/${project.id}/brd`, { brd: edited, baseVersion: latest.version });
    assert.equal(stale.status, 400);
    assert.match(stale.body.error, /while you were editing/);
  });

  test("exports PDF and Word files", async () => {
    const pdf = await owner("GET", `/api/projects/${project.id}/export/pdf`);
    assert.equal(pdf.headers.get("content-type"), "application/pdf");
    assert.equal(Buffer.from(pdf.body).subarray(0, 4).toString(), "%PDF");

    const docx = await owner("GET", `/api/projects/${project.id}/export/docx`);
    assert.equal(Buffer.from(docx.body).subarray(0, 2).toString(), "PK");
  });
});

describe("demo", () => {
  test("gives visitors a private, expiring workspace that never calls an AI", async () => {
    const visitor = client();
    assert.equal((await visitor("POST", "/api/demo")).body.role, "demo");
    const project: Project = (await visitor("POST", "/api/analyze", { transcript: "x".repeat(60) })).body;
    assert.equal(project.provider, "demo");
    assert.ok(project.expiresAt && new Date(project.expiresAt).getTime() > Date.now());
    assert.equal((await visitor("GET", "/api/invites")).status, 403);
  });
});
