import { useCallback, useEffect, useState } from "react";
import { TranscriptInput } from "./components/TranscriptInput";
import { BrdView } from "./components/BrdView";
import { RecentProjects } from "./components/RecentProjects";
import { SignIn } from "./components/SignIn";
import { api } from "./lib/api";
import type { Project } from "./types";

const projectIdFromUrl = () => new URLSearchParams(window.location.search).get("project");

function setProjectInUrl(id: string | null) {
  const url = id ? `/?project=${id}` : "/";
  window.history.pushState(null, "", url);
}

export default function App() {
  const [session, setSession] = useState<{ authRequired: boolean; signedIn: boolean } | null>(null);

  const checkSession = useCallback(() => {
    api
      .session()
      .then(setSession)
      .catch(() => setSession({ authRequired: false, signedIn: true }));
  }, []);

  useEffect(checkSession, [checkSession]);

  if (!session) return null;
  if (!session.signedIn) return <SignIn onSignedIn={checkSession} />;

  const signOut = session.authRequired
    ? async () => {
        await api.signOut();
        checkSession();
      }
    : undefined;

  return <Workspace onSignOut={signOut} />;
}

function Workspace({ onSignOut }: { onSignOut?: () => void }) {
  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const open = useCallback(async (id: string) => {
    try {
      setProject(await api.getProject(id));
      setProjectInUrl(id);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't open that project.");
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
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const goHome = () => {
    setProject(null);
    setProjectInUrl(null);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-5">
          <button type="button" onClick={goHome} className="text-left">
            <h1 className="text-xl font-bold text-slate-900">BRD Agent</h1>
            <p className="text-sm text-slate-600">Turn a requirements meeting into a draft BRD and the follow-up questions that replace the next meeting.</p>
          </button>
          <div className="flex items-center gap-2">
            {project && (
              <button type="button" onClick={goHome} className="whitespace-nowrap rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50">
                + New BRD
              </button>
            )}
            {onSignOut && (
              <button type="button" onClick={onSignOut} className="whitespace-nowrap px-3 py-2 text-sm font-medium text-slate-500 hover:text-slate-800">
                Sign out
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-6 py-8">
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">{error}</div>}
        {project ? (
          <BrdView project={project} onChange={setProject} />
        ) : (
          <>
            <TranscriptInput loading={loading} onAnalyze={handleAnalyze} />
            <RecentProjects onOpen={open} />
          </>
        )}
      </main>
    </div>
  );
}
