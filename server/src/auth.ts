import { createHmac, timingSafeEqual } from "node:crypto";
import type { NextFunction, Request, Response } from "express";

const cookieName = "brd_auth";
const password = () => process.env.APP_PASSWORD || "";

const sessionToken = () => createHmac("sha256", password()).update("brd-agent-session").digest("hex");

const same = (a: string, b: string) => {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
};

function readCookie(req: Request, name: string) {
  const header = req.headers.cookie ?? "";
  for (const part of header.split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return "";
}

export const authEnabled = () => password().length > 0;

export function isSignedIn(req: Request) {
  return !authEnabled() || same(readCookie(req, cookieName), sessionToken());
}

export function signIn(req: Request, res: Response) {
  const attempt = typeof req.body?.password === "string" ? req.body.password : "";
  if (!authEnabled() || !same(attempt, password())) {
    res.status(401).json({ error: "Wrong password." });
    return;
  }
  res.cookie(cookieName, sessionToken(), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 30 * 24 * 60 * 60 * 1000
  });
  res.json({ ok: true });
}

export function signOut(_req: Request, res: Response) {
  res.clearCookie(cookieName);
  res.json({ ok: true });
}

export function requireSignIn(req: Request, res: Response, next: NextFunction) {
  if (isSignedIn(req)) {
    next();
    return;
  }
  res.status(401).json({ error: "Please sign in." });
}
