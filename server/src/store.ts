import { collection } from "./db.js";
import type { Project, ProjectSummary, PublicUser } from "./types.js";

export { storageName } from "./db.js";

const projects = collection<Project>("projects", ["links.token", "ownerId"]);

export async function saveProject(project: Project): Promise<Project> {
  project.updatedAt = new Date().toISOString();
  await projects.save(project);
  return project;
}

export const getProject = (id: string) => projects.get(id);

export function canAccess(project: Project, user: PublicUser) {
  return project.ownerId === user.id || (user.role === "admin" && !project.ownerId);
}

export async function findByToken(token: string) {
  const project = await projects.findOne("links.token", token);
  const link = project?.links.find((l) => l.token === token);
  return project && link ? { project, link } : null;
}

export async function listProjects(user: PublicUser): Promise<ProjectSummary[]> {
  const owned = await projects.findMany("ownerId", user.id);
  const legacy = user.role === "admin" ? (await projects.all()).filter((p) => !p.ownerId) : [];

  return [...owned, ...legacy]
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
