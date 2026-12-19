import { promises as fs } from "node:fs";
import path from "node:path";
import type { Project, ProjectSummary } from "./types.js";

const file = path.resolve("data", "projects.json");
let cache: Record<string, Project> | null = null;

async function load(): Promise<Record<string, Project>> {
  if (cache) return cache;
  try {
    cache = JSON.parse(await fs.readFile(file, "utf8")) as Record<string, Project>;
  } catch {
    cache = {};
  }
  return cache;
}

export async function saveProject(project: Project): Promise<Project> {
  const projects = await load();
  project.updatedAt = new Date().toISOString();
  projects[project.id] = project;
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, JSON.stringify(projects, null, 2));
  return project;
}

export async function getProject(id: string): Promise<Project | null> {
  return (await load())[id] ?? null;
}

export async function findByToken(token: string) {
  for (const project of Object.values(await load())) {
    const link = project.links.find((l) => l.token === token);
    if (link) return { project, link };
  }
  return null;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  return Object.values(await load())
    .map((p) => {
      const current = p.versions[p.versions.length - 1];
      return {
        id: p.id,
        name: p.name,
        updatedAt: p.updatedAt,
        version: current.version,
        requirements: current.brd.requirements.length,
        openQuestions: current.brd.openQuestions.length,
        pendingAnswers: p.answers.filter((a) => !a.merged).length
      };
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
