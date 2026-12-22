import { useState } from "react";
import { api } from "../lib/api";
import { brand } from "../brand";
import { Logo, buttonPrimary, buttonSecondary, field } from "./Brand";

type Mode = "sign-in" | "sign-up";

export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [mode, setMode] = useState<Mode>(new URLSearchParams(window.location.search).get("invite") ? "sign-up" : "sign-in");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inviteCode, setInviteCode] = useState(new URLSearchParams(window.location.search).get("invite") ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<"form" | "demo" | null>(null);

  const run = async (kind: "form" | "demo", action: () => Promise<unknown>) => {
    setBusy(kind);
    setError(null);
    try {
      await action();
      window.history.replaceState(null, "", "/");
      onSignedIn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    run("form", () => (mode === "sign-in" ? api.signIn(email, password) : api.register(name, email, password, inviteCode)));
  };

  const switchTo = (next: Mode) => {
    setMode(next);
    setError(null);
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_520px]">
      <div className="flex flex-col justify-between bg-ink px-8 py-10 text-white sm:px-14">
        <div className="flex items-center gap-3">
          <Logo className="h-9 w-9" />
          <span className="text-lg font-semibold">{brand.name}</span>
        </div>
        <div className="my-14 max-w-xl">
          <p className="font-serif text-3xl leading-snug sm:text-[40px] sm:leading-tight">{brand.tagline}</p>
          <p className="mt-5 text-[17px] leading-relaxed text-white/70">
            Drafts the BRD from the transcript, checks every requirement against what was said, and collects the missing answers from each
            stakeholder.
          </p>
          <button
            type="button"
            onClick={() => run("demo", api.startDemo)}
            disabled={busy !== null}
            className="mt-8 inline-flex items-center rounded-md bg-white px-5 py-3 text-sm font-semibold text-ink hover:bg-canvas disabled:opacity-60"
          >
            {busy === "demo" ? "Opening the demo..." : "Try the demo"}
          </button>
          <p className="mt-3 text-sm text-white/50">No account needed. Uses a sample meeting and clears itself after a day.</p>
        </div>
        <p className="text-sm text-white/50">Requirements, verified at the source.</p>
      </div>

      <div className="flex items-center justify-center bg-white px-8 py-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold text-ink">{mode === "sign-in" ? "Sign in" : "Create your account"}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {mode === "sign-in" ? "Open your BRDs." : "You need an invite code from someone already using " + brand.name + "."}
          </p>

          <div className="mt-8 space-y-4">
            {mode === "sign-up" && (
              <div>
                <label htmlFor="name" className="block text-sm font-medium text-ink-soft">
                  Your name
                </label>
                <input id="name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" className={`${field} mt-1`} />
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-ink-soft">
                Email
              </label>
              <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" className={`${field} mt-1`} />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-ink-soft">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
                className={`${field} mt-1`}
              />
              {mode === "sign-up" && <p className="mt-1 text-xs text-muted">At least 8 characters.</p>}
            </div>
            {mode === "sign-up" && (
              <div>
                <label htmlFor="invite" className="block text-sm font-medium text-ink-soft">
                  Invite code
                </label>
                <input id="invite" value={inviteCode} onChange={(e) => setInviteCode(e.target.value)} autoComplete="off" className={`${field} mt-1 tabular`} />
              </div>
            )}
          </div>

          {error && (
            <p role="alert" className="mt-3 text-sm text-conflict">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy !== null || !email || !password} className={`${buttonPrimary} mt-6 w-full`}>
            {busy === "form" ? "Please wait..." : mode === "sign-in" ? "Sign in" : "Create account"}
          </button>

          <p className="mt-6 text-sm text-ink-soft">
            {mode === "sign-in" ? "Have an invite code? " : "Already have an account? "}
            <button
              type="button"
              onClick={() => switchTo(mode === "sign-in" ? "sign-up" : "sign-in")}
              className="font-semibold text-ink underline decoration-rule underline-offset-4 hover:decoration-ink"
            >
              {mode === "sign-in" ? "Create an account" : "Sign in"}
            </button>
          </p>

          <button type="button" onClick={() => run("demo", api.startDemo)} disabled={busy !== null} className={`${buttonSecondary} mt-8 w-full lg:hidden`}>
            Try the demo instead
          </button>
        </form>
      </div>
    </div>
  );
}
