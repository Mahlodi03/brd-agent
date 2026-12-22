import { promises as fs } from "node:fs";
import path from "node:path";
import { MongoClient, type Db } from "mongodb";

export interface Record {
  id: string;
  expiresAt?: string;
}

export interface Collection<T extends Record> {
  save(doc: T): Promise<void>;
  get(id: string): Promise<T | null>;
  findOne(field: string, value: string): Promise<T | null>;
  findMany(field: string, value: string): Promise<T[]>;
  all(): Promise<T[]>;
  remove(id: string): Promise<void>;
}

const isLive = (doc: Record) => !doc.expiresAt || new Date(doc.expiresAt).getTime() > Date.now();

function valuesAt(doc: unknown, field: string): unknown[] {
  return field.split(".").reduce<unknown[]>(
    (values, key) => values.flatMap((v) => (Array.isArray(v) ? v : [v])).map((v) => (v as { [k: string]: unknown } | undefined)?.[key]),
    [doc]
  ).flatMap((v) => (Array.isArray(v) ? v : [v]));
}

function fileCollection<T extends Record>(name: string): Collection<T> {
  const file = path.resolve("data", `${name}.json`);
  let cache: { [id: string]: T } | null = null;

  const load = async () => {
    if (cache) return cache;
    try {
      cache = JSON.parse(await fs.readFile(file, "utf8")) as { [id: string]: T };
    } catch {
      cache = {};
    }
    return cache;
  };

  const persist = async () => {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(cache, null, 2));
  };

  const live = async () => Object.values(await load()).filter(isLive);

  return {
    async save(doc) {
      (await load())[doc.id] = doc;
      await persist();
    },
    async get(id) {
      const doc = (await load())[id];
      return doc && isLive(doc) ? doc : null;
    },
    async findOne(field, value) {
      return (await live()).find((doc) => valuesAt(doc, field).includes(value)) ?? null;
    },
    async findMany(field, value) {
      return (await live()).filter((doc) => valuesAt(doc, field).includes(value));
    },
    all: live,
    async remove(id) {
      delete (await load())[id];
      await persist();
    }
  };
}

let database: Promise<Db> | null = null;

function connect(uri: string) {
  database ??= new MongoClient(uri).connect().then((client) => client.db(process.env.MONGODB_DB || "brd-agent"));
  return database;
}

function mongoCollection<T extends Record>(name: string, uri: string, indexes: string[]): Collection<T> {
  type Stored = Omit<T, "expiresAt"> & { _id: string; expiresAt?: Date };

  let ready: Promise<import("mongodb").Collection<Stored>> | null = null;
  const collection = () => {
    ready ??= connect(uri).then(async (db) => {
      const result = db.collection<Stored>(name);
      await result.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
      for (const field of indexes) await result.createIndex({ [field]: 1 });
      return result;
    });
    return ready;
  };

  const toStored = (doc: T) => {
    const { expiresAt, ...rest } = doc;
    return { ...rest, _id: doc.id, ...(expiresAt ? { expiresAt: new Date(expiresAt) } : {}) } as unknown as Stored;
  };

  const fromStored = (doc: Stored | null): T | null => {
    if (!doc) return null;
    const { _id, expiresAt, ...rest } = doc;
    const result = { ...rest, ...(expiresAt ? { expiresAt: expiresAt.toISOString() } : {}) } as unknown as T;
    return isLive(result) ? result : null;
  };

  const notExpired = { $or: [{ expiresAt: { $exists: false } }, { expiresAt: { $gt: new Date() } }] };

  return {
    async save(doc) {
      const stored = toStored(doc);
      const { _id, ...replacement } = stored as Stored & { _id: string };
      await (await collection()).replaceOne({ _id: doc.id } as never, replacement as never, { upsert: true });
    },
    async get(id) {
      return fromStored((await (await collection()).findOne({ _id: id } as never)) as Stored | null);
    },
    async findOne(field, value) {
      return fromStored((await (await collection()).findOne({ [field]: value, ...notExpired } as never)) as Stored | null);
    },
    async findMany(field, value) {
      const docs = await (await collection()).find({ [field]: value, ...notExpired } as never).toArray();
      return docs.map((doc) => fromStored(doc as Stored)).filter((doc): doc is T => doc !== null);
    },
    async all() {
      const docs = await (await collection()).find(notExpired as never).toArray();
      return docs.map((doc) => fromStored(doc as Stored)).filter((doc): doc is T => doc !== null);
    },
    async remove(id) {
      await (await collection()).deleteOne({ _id: id } as never);
    }
  };
}

export const storageName = process.env.MONGODB_URI ? "mongodb" : "file";

export function collection<T extends Record>(name: string, indexes: string[] = []): Collection<T> {
  return process.env.MONGODB_URI ? mongoCollection<T>(name, process.env.MONGODB_URI, indexes) : fileCollection<T>(name);
}
