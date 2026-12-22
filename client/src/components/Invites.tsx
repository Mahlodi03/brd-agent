import { useEffect, useState } from "react";
import { api, type InviteRow } from "../lib/api";
import { brand } from "../brand";
import { buttonPrimary } from "./Brand";

const formatDate = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
const inviteUrl = (code: string) => `${window.location.origin}/?invite=${code}`;

export function Invites() {
  const [invites, setInvites] = useState<InviteRow[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () =>
    api
      .listInvites()
      .then(setInvites)
      .catch((e) => setError(e instanceof Error ? e.message : "Invites couldn't be loaded."));

  useEffect(() => {
    load();
  }, []);

  const create = async () => {
    setBusy(true);
    setError(null);
    try {
      const { code } = await api.createInvite();
      await navigator.clipboard.writeText(inviteUrl(code)).catch(() => undefined);
      setCopied(code);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : "The invite couldn't be created.");
    } finally {
      setBusy(false);
    }
  };

  const copy = async (code: string) => {
    await navigator.clipboard.writeText(inviteUrl(code));
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  const remove = async (code: string) => {
    await api.deleteInvite(code);
    await load();
  };

  return (
    <div className="max-w-3xl">
      <h1 className="text-3xl font-semibold tracking-tight text-ink">Invite people</h1>
      <p className="mt-3 max-w-2xl text-[17px] leading-relaxed text-ink-soft">
        Each invite works once. The person who uses it gets their own {brand.name} account, and only they can see the BRDs they create.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button type="button" onClick={create} disabled={busy} className={buttonPrimary}>
          {busy ? "Creating..." : "Create invite link"}
        </button>
        {copied && <span className="text-sm text-approve">Invite link copied. Send it to the person you're inviting.</span>}
      </div>
      {error && <p className="mt-3 text-sm text-conflict">{error}</p>}

      <div className="mt-8 rounded-md border border-rule bg-white">
        {invites && invites.length === 0 && <p className="px-5 py-6 text-sm text-muted">No invites yet. Create one to add your first teammate.</p>}
        <ul className="divide-y divide-rule">
          {invites?.map((invite) => (
            <li key={invite.code} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <div className="tabular font-semibold tracking-wide text-ink">{invite.code}</div>
                <div className="mt-0.5 text-sm text-muted">
                  {invite.usedBy ? `Used by ${invite.usedBy} on ${formatDate(invite.usedAt!)}` : `Created ${formatDate(invite.createdAt)}, not used yet`}
                </div>
              </div>
              {!invite.usedBy && (
                <div className="flex gap-2">
                  <button type="button" onClick={() => copy(invite.code)} className="rounded-md border border-rule px-3 py-1.5 text-sm font-semibold text-ink hover:border-ink-soft">
                    {copied === invite.code ? "Copied" : "Copy link"}
                  </button>
                  <button type="button" onClick={() => remove(invite.code)} className="rounded-md px-3 py-1.5 text-sm font-semibold text-conflict hover:bg-conflict-soft">
                    Cancel
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
