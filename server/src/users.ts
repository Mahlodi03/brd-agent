import { randomBytes, randomUUID, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { collection } from "./db.js";
import type { Invite, PublicUser, User } from "./types.js";

const scryptAsync = promisify(scrypt) as (password: string, salt: string, length: number) => Promise<Buffer>;

const users = collection<User>("users", ["email"]);
const invites = collection<Invite>("invites");

export class AuthError extends Error {}

export const ownerCode = () => process.env.APP_PASSWORD || "";
export const accountsEnabled = () => ownerCode().length > 0;

export const localUser: PublicUser = { id: "local", name: "You", email: "", role: "admin" };

export const toPublic = ({ id, name, email, role }: User): PublicUser => ({ id, name, email, role });

const normalise = (email: string) => email.trim().toLowerCase();

const sameText = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scryptAsync(password, salt, 64);
  return `${salt}:${hash.toString("hex")}`;
}

async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const attempt = await scryptAsync(password, salt, 64);
  const expected = Buffer.from(hash, "hex");
  return attempt.length === expected.length && timingSafeEqual(attempt, expected);
}

export const getUser = (id: string) => users.get(id);

export async function signInUser(email: string, password: string) {
  const user = await users.findOne("email", normalise(email));
  if (!user || user.role === "demo" || !(await checkPassword(password, user.passwordHash))) {
    throw new AuthError("That email and password don't match an account.");
  }
  return user;
}

export async function register(name: string, email: string, password: string, code: string) {
  const cleanEmail = normalise(email);
  if (!name.trim()) throw new AuthError("Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new AuthError("Enter a valid email address.");
  if (password.length < 8) throw new AuthError("Use a password of at least 8 characters.");
  if (await users.findOne("email", cleanEmail)) throw new AuthError("An account with that email already exists. Sign in instead.");

  const isOwner = sameText(code.trim(), ownerCode());
  const invite = isOwner ? null : await invites.get(code.trim().toUpperCase());
  if (!isOwner && (!invite || invite.usedBy)) throw new AuthError("That invite code isn't valid or has already been used.");

  const user: User = {
    id: randomUUID(),
    name: name.trim(),
    email: cleanEmail,
    role: isOwner ? "admin" : "member",
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString()
  };
  await users.save(user);

  if (invite) {
    invite.usedBy = user.id;
    invite.usedAt = new Date().toISOString();
    await invites.save(invite);
  }
  return user;
}

export async function createDemoUser() {
  const user: User = {
    id: `demo-${randomUUID()}`,
    name: "Demo visitor",
    email: "",
    role: "demo",
    passwordHash: "",
    createdAt: new Date().toISOString(),
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  };
  await users.save(user);
  return user;
}

const inviteAlphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export async function createInvite(admin: PublicUser) {
  const bytes = randomBytes(8);
  const code = Array.from(bytes, (b) => inviteAlphabet[b % inviteAlphabet.length]).join("");
  const invite: Invite = { id: `${code.slice(0, 4)}-${code.slice(4)}`, createdBy: admin.id, createdAt: new Date().toISOString() };
  await invites.save(invite);
  return invite;
}

export async function listInvites(admin: PublicUser) {
  const mine = await invites.findMany("createdBy", admin.id);
  const people = await Promise.all(mine.map((i) => (i.usedBy ? users.get(i.usedBy) : null)));
  return mine
    .map((invite, i) => ({ code: invite.id, createdAt: invite.createdAt, usedAt: invite.usedAt ?? null, usedBy: people[i]?.name ?? null }))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function deleteInvite(admin: PublicUser, code: string) {
  const invite = await invites.get(code);
  if (invite && invite.createdBy === admin.id && !invite.usedBy) await invites.remove(code);
}
