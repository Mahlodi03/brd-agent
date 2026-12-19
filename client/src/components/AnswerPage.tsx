import { useEffect, useState } from "react";
import type { AnswerPageData } from "../types";
import { api } from "../lib/api";

export function AnswerPage({ token }: { token: string }) {
  const [data, setData] = useState<AnswerPageData | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    api
      .getAnswerPage(token)
      .then((page) => {
        setData(page);
        setAnswers(Object.fromEntries(page.questions.map((q) => [q.id, q.answer])));
      })
      .catch((e) => setError(e instanceof Error ? e.message : "This link could not be loaded."));
  }, [token]);

  const submit = async () => {
    setSending(true);
    setError(null);
    try {
      await api.submitAnswers(
        token,
        Object.entries(answers).map(([questionId, answer]) => ({ questionId, answer }))
      );
      setSent(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Your answers could not be sent.");
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-2xl">
        {!data && !error && <p className="text-slate-500">Loading...</p>}
        {!data && error && <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-rose-800">{error}</div>}

        {data && sent && (
          <div className="rounded-xl border border-emerald-200 bg-white p-8 text-center shadow-sm">
            <div className="text-4xl">✓</div>
            <h1 className="mt-3 text-xl font-bold text-slate-900">Thanks, {data.stakeholder.split(" ")[0]}!</h1>
            <p className="mt-2 text-slate-600">Your answers have been added to the {data.projectName} requirements. You can close this page.</p>
            <button type="button" onClick={() => setSent(false)} className="mt-4 text-sm font-medium text-indigo-600 hover:underline">
              Edit my answers
            </button>
          </div>
        )}

        {data && !sent && (
          <div className="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
            <p className="text-sm font-medium text-indigo-600">{data.projectName}</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900">Hi {data.stakeholder.split(" ")[0]}, a few quick questions</h1>
            <p className="mt-2 text-slate-600">
              Your answers go straight into the requirements document, so we don't need another meeting. Short answers are perfect.
            </p>

            {data.questions.length === 0 ? (
              <p className="mt-6 text-emerald-700">You have no open questions right now. Thank you!</p>
            ) : (
              <div className="mt-6 space-y-5">
                {data.questions.map((q, i) => (
                  <label key={q.id} className="block">
                    <span className="font-medium text-slate-900">
                      {i + 1}. {q.question}
                    </span>
                    <textarea
                      value={answers[q.id] ?? ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      rows={3}
                      className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-2 focus:border-indigo-500 focus:outline-none"
                    />
                  </label>
                ))}
                {error && <div className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{error}</div>}
                <button
                  type="button"
                  onClick={submit}
                  disabled={sending || !Object.values(answers).some((a) => a.trim())}
                  className="w-full rounded-lg bg-indigo-600 px-5 py-3 font-semibold text-white hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {sending ? "Sending..." : "Send answers"}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
