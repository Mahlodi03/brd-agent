import { useState } from "react";
import { api } from "../lib/api";
import { brand } from "../brand";
import { Logo, buttonPrimary, field } from "./Brand";

export function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await api.signIn(password);
      onSignedIn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen lg:grid-cols-[minmax(0,1fr)_480px]">
      <div className="flex flex-col justify-between bg-ink px-8 py-10 text-white sm:px-14">
        <div className="flex items-center gap-3">
          <Logo className="h-9 w-9" />
          <span className="text-lg font-semibold">{brand.name}</span>
        </div>
        <div className="my-16 max-w-xl">
          <p className="font-serif text-3xl leading-snug sm:text-[40px] sm:leading-tight">{brand.tagline}</p>
          <p className="mt-5 text-[17px] leading-relaxed text-white/70">
            Drafts the BRD from the transcript, checks every requirement against what was said, and collects the missing answers from each
            stakeholder.
          </p>
        </div>
        <p className="text-sm text-white/50">Requirements, verified at the source.</p>
      </div>

      <div className="flex items-center justify-center bg-white px-8 py-12">
        <form onSubmit={submit} className="w-full max-w-sm">
          <h1 className="text-2xl font-semibold text-ink">Sign in</h1>
          <p className="mt-1 text-sm text-ink-soft">Enter the password to open your BRDs.</p>
          <label htmlFor="password" className="mt-8 block text-sm font-medium text-ink-soft">
            Password
          </label>
          <input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus className={`${field} mt-1`} />
          {error && (
            <p role="alert" className="mt-2 text-sm text-conflict">
              {error}
            </p>
          )}
          <button type="submit" disabled={busy || !password} className={`${buttonPrimary} mt-5 w-full`}>
            {busy ? "Signing in..." : "Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
