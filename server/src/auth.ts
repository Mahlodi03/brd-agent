import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";
import { AuthError, accountsEnabled, createDemoUser, getUser, localUser, ownerCode, register, signInUser, toPublic } from "./users.js";
import type { PublicUser, SessionInfo, User } from "./types.js";

const cookieName = "onemeeting_session";
const maxAge = 30 * 24 * 60 * 60 * 1000;

const secret = () => process.env.SESSION_SECRET || createHash("sha256").update(`onemeeting:${ownerCode()}`).digest("hex");

const sign = (userId: string) => `${userId}.${createHmac("sha256", secret()).update(userId).digest("hex")}`;

function verify(token: string) {
  const dot = token.lastIndexOf(".");
  if (dot < 1) return null;
  const userId = token.slice(0, dot);
  const expected = Buffer.from(sign(userId));
  const actual = Buffer.from(token);
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? userId : null;
}

function readCookie(req: Request) {
  for (const part of (req.headers.cookie ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === cookieName) return decodeURIComponent(value.join("="));
  }
  return "";
}

async function currentUser(req: Request): Promise<PublicUser | null> {
  if (!accountsEnabled()) return localUser;
  const userId = verify(readCookie(req));
  const user = userId ? await getUser(userId) : null;
  return user ? toPublic(user) : null;
}

function startSession(res: Response, user: User) {
  res.cookie(cookieName, sign(user.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: user.role === "demo" ? 24 * 60 * 60 * 1000 : maxAge
  });
}

const attempts = new Map<string, { count: number; resetAt: number }>();

function tooManyAttempts(req: Request) {
  const key = req.ip ?? "unknown";
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }
  entry.count++;
  return entry.count > 10;
}

const clearAttempts = (req: Request) => attempts.delete(req.ip ?? "unknown");

const text = (value: unknown) => (typeof value === "string" ? value : "");

export async function session(req: Request, res: Response) {
  const info: SessionInfo = { authRequired: accountsEnabled(), user: await currentUser(req) };
  res.json(info);
}

export async function signIn(req: Request, res: Response) {
  if (tooManyAttempts(req)) {
    res.status(429).json({ error: "Too many attempts. Wait 15 minutes and try again." });
    return;
  }
  try {
    const user = await signInUser(text(req.body?.email), text(req.body?.password));
    clearAttempts(req);
    startSession(res, user);
    res.json(toPublic(user));
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    res.status(401).json({ error: error.message });
  }
}

export async function signUp(req: Request, res: Response) {
  if (tooManyAttempts(req)) {
    res.status(429).json({ error: "Too many attempts. Wait 15 minutes and try again." });
    return;
  }
  try {
    const user = await register(text(req.body?.name), text(req.body?.email), text(req.body?.password), text(req.body?.inviteCode));
    clearAttempts(req);
    startSession(res, user);
    res.json(toPublic(user));
  } catch (error) {
    if (!(error instanceof AuthError)) throw error;
    res.status(400).json({ error: error.message });
  }
}

export async function startDemo(_req: Request, res: Response) {
  const user = await createDemoUser();
  startSession(res, user);
  res.json(toPublic(user));
}

export function signOut(_req: Request, res: Response) {
  res.clearCookie(cookieName);
  res.json({ ok: true });
}

export async function requireUser(req: Request, res: Response, next: NextFunction) {
  try {
    const user = await currentUser(req);
    if (!user) {
      res.status(401).json({ error: "Please sign in." });
      return;
    }
    res.locals.user = user;
    next();
  } catch (error) {
    next(error);
  }
}

export function requireAdmin(_req: Request, res: Response, next: NextFunction) {
  if ((res.locals.user as PublicUser | undefined)?.role !== "admin") {
    res.status(403).json({ error: "Only admins can manage invites." });
    return;
  }
  next();
}
