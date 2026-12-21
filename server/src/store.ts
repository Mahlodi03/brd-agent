import { promises as fs } from "node:fs";
import path from "node:path";
import { MongoClient, type Collection } from "mongodb";
import type { Project, ProjectSummary } from "./types.js";

interface Store {
  save(project: Project): Promise<void>;
  get(id: string): Promise<Project | null>;
  byToken(token: string): Promise<Project | null>;
  all(): Promise<Project[]>;
}

type ProjectDocument = Project & { _id: string };

function mongoStore(uri: string): Store {
  const client = new MongoClient(uri);
  let collection: Promise<Collection<ProjectDocument>> | null = null;

  const projects = () => {
    collection ??= client.connect().then(async (connected) => {
      const result = connected.db(process.env.MONGODB_DB || "brd-agent").collection<ProjectDocument>("projects");
      await result.createIndex({ "links.token": 1 });
      return result;
    });
    return collection;
  };

  const clean = (doc: ProjectDocument | null): Project | null => {
    if (!doc) return null;
    const { _id, ...project } = doc;
    return project;
  };

  return {
    async save(project) {
      await (await projects()).replaceOne({ _id: project.id }, { ...project }, { upsert: true });
    },
    async get(id) {
      return clean(await (await projects()).findOne({ _id: id }));
    },
    async byToken(token) {
      return clean(await (await projects()).findOne({ "links.token": token }));
    },
    async all() {
      const docs = await (await projects()).find().toArray();
      return docs.map((doc) => clean(doc)!);
    }
  };
}

function fileStore(): Store {
  const file = path.resolve("data", "projects.json");
  let cache: Record<string, Project> | null = null;

  const load = async () => {
    if (cache) return cache;
    try {
      cache = JSON.parse(await fs.readFile(file, "utf8")) as Record<string, Project>;
    } catch {
      cache = {};
    }
    return cache;
  };

  return {
    async save(project) {
      const projects = await load();
      projects[project.id] = project;
      await fs.mkdir(path.dirname(file), { recursive: true });
      await fs.writeFile(file, JSON.stringify(projects, null, 2));
    },
    async get(id) {
      return (await load())[id] ?? null;
    },
    async byToken(token) {
      return Object.values(await load()).find((p) => p.links.some((l) => l.token === token)) ?? null;
    },
    async all() {
      return Object.values(await load());
    }
  };
}

const store = process.env.MONGODB_URI ? mongoStore(process.env.MONGODB_URI) : fileStore();

export const storageName = process.env.MONGODB_URI ? "mongodb" : "file";

export async function saveProject(project: Project): Promise<Project> {
  project.updatedAt = new Date().toISOString();
  await store.save(project);
  return project;
}

export const getProject = (id: string) => store.get(id);

export async function findByToken(token: string) {
  const project = await store.byToken(token);
  const link = project?.links.find((l) => l.token === token);
  return project && link ? { project, link } : null;
}

export async function listProjects(): Promise<ProjectSummary[]> {
  return (await store.all())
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
