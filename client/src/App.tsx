import { useCallback, useEffect, useState } from "react";
import { TranscriptInput } from "./components/TranscriptInput";
import { BrdView } from "./components/BrdView";
import { RecentProjects } from "./components/RecentProjects";
import { SignIn } from "./components/SignIn";
import { Invites } from "./components/Invites";
import { TopBar, buttonOnDark } from "./components/Brand";
import { api } from "./lib/api";
import type { Project, PublicUser, SessionInfo } from "./types";

const projectIdFromUrl = () => new URLSearchParams(window.location.search).get("project");

function setProjectInUrl(id: string | null) {
  window.history.pushState(null, "", id ? `/?project=${id}` : "/");
}

export default function App() {
  const [session, setSession] = useState<SessionInfo | null>(null);

  const checkSession = useCallback(() => {
    api
      .session()
      .then(setSession)
      .catch(() => setSession({ authRequired: false, user: { id: "local", name: "You", email: "", role: "admin" } }));
  }, []);

  useEffect(checkSession, [checkSession]);

  if (!session) return null;
  if (!session.user) return <SignIn onSignedIn={checkSession} />;

  const signOut = session.authRequired
    ? async () => {
        await api.signOut();
        window.history.replaceState(null, "", "/");
        checkSession();
      }
    : undefined;

  return <Workspace key={session.user.id} user={session.user} accounts={session.authRequired} onSignOut={signOut} />;
}

function Workspace({ user, accounts, onSignOut }: { user: PublicUser; accounts: boolean; onSignOut?: () => void }) {
  const [view, setView] = useState<"home" | "invites">("home");
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = useCallback(async (id: string) => {
    try {
      setProject(await api.getProject(id));
      setProjectInUrl(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "That BRD couldn't be opened.");
      setProjectInUrl(null);
    }
  }, []);

  useEffect(() => {
    const id = projectIdFromUrl();
    if (id) open(id);
    const onBack = () => {
      const backId = projectIdFromUrl();
      if (backId) open(backId);
      else setProject(null);
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, [open]);

  useEffect(() => {
    if (!project) return;
    const timer = setInterval(() => {
      api.getProject(project.id).then((latest) => {
        if (latest.updatedAt !== project.updatedAt) setProject(latest);
      });
    }, 10000);
    return () => clearInterval(timer);
  }, [project]);

  const handleAnalyze = async (transcript: string, projectName: string) => {
    setLoading(true);
    setError(null);
    try {
      const created = await api.analyze(transcript, projectName);
      setProject(created);
      setProjectInUrl(created.id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "The BRD couldn't be drafted. Try again.");
    } finally {
      setLoading(false);
    }
  };

  const goHome = () => {
    setProject(null);
    setView("home");
    setError(null);
    setProjectInUrl(null);
  };

  const openInvites = () => {
    setProject(null);
    setView("invites");
    setError(null);
    setProjectInUrl(null);
  };

  const isDemo = user.role === "demo";

  return (
    <div className="min-h-screen bg-canvas">
      <TopBar onHome={goHome}>
        {(project || view !== "home") && (
          <button type="button" onClick={goHome} className={buttonOnDark}>
            New BRD
          </button>
        )}
        {accounts && user.role === "admin" && view !== "invites" && (
          <button type="button" onClick={openInvites} className="hidden px-3 py-2 text-sm font-medium text-white/80 hover:text-white sm:block">
            Invite people
          </button>
        )}
        {onSignOut && (
          <button type="button" onClick={onSignOut} className="px-3 py-2 text-sm font-medium text-white/70 hover:text-white">
            {isDemo ? "Leave demo" : "Sign out"}
          </button>
        )}
      </TopBar>

      {isDemo && (
        <div className="border-b border-attention/20 bg-attention-soft">
          <p className="mx-auto max-w-7xl px-5 py-2.5 text-sm text-ink sm:px-8">
            You're in the demo. Drafts always use the sample meeting, nothing is sent to an AI, and your workspace clears itself after 24 hours.
          </p>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-5 py-8 sm:px-8 sm:py-10">
        {error && (
          <div role="alert" className="mb-6 rounded-md border-l-4 border-conflict bg-conflict-soft px-4 py-3 text-sm text-conflict">
            {error}
          </div>
        )}
        {view === "invites" ? (
          <Invites />
        ) : project ? (
          <BrdView project={project} onChange={setProject} />
        ) : (
          <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div>
              {accounts && !isDemo && <p className="mb-2 text-sm font-medium text-ink-soft">Hi {user.name.split(" ")[0]}.</p>}
              <h1 className="max-w-2xl text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[40px]">
                Paste the meeting. Get the requirements.
              </h1>
              <p className="mt-4 max-w-2xl text-[17px] leading-relaxed text-ink-soft">
                The agent drafts the BRD, checks every requirement against what was actually said, and writes each stakeholder's follow-up
                questions, so nobody needs a second meeting.
              </p>
              <div className="mt-8">
                <TranscriptInput loading={loading} onAnalyze={handleAnalyze} demo={isDemo} />
              </div>
            </div>
            <RecentProjects onOpen={open} />
          </div>
        )}
      </main>
    </div>
  );
}
