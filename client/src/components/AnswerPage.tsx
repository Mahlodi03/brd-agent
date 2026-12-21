import { useEffect, useState } from "react";
import type { AnswerPageData } from "../types";
import { api } from "../lib/api";
import { TopBar, buttonPrimary, field } from "./Brand";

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
      .catch((e) => setError(e instanceof Error ? e.message : "This link couldn't be opened."));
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
      setError(e instanceof Error ? e.message : "Your answers couldn't be sent. Try again.");
    } finally {
      setSending(false);
    }
  };

  const firstName = data?.stakeholder.split(" ")[0];

  return (
    <div className="min-h-screen bg-canvas">
      <TopBar />
      <main className="mx-auto max-w-2xl px-5 py-10 sm:py-14">
        {!data && !error && <p className="text-muted">Loading your questions...</p>}
        {!data && error && (
          <div role="alert" className="rounded-md border-l-4 border-conflict bg-conflict-soft px-5 py-4 text-conflict">
            {error} Ask the person who sent it for a new link.
          </div>
        )}

        {data && sent && (
          <div className="rounded-md border border-rule bg-white px-8 py-10">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-approve-soft text-xl text-approve" aria-hidden="true">
              ✓
            </div>
            <h1 className="mt-5 text-2xl font-semibold text-ink">Thanks, {firstName}. Your answers are in.</h1>
            <p className="mt-2 leading-relaxed text-ink-soft">They've been added to the {data.projectName} requirements. You can close this page.</p>
            <button type="button" onClick={() => setSent(false)} className="mt-6 text-sm font-medium text-ink underline decoration-rule underline-offset-4 hover:decoration-ink">
              Change my answers
            </button>
          </div>
        )}

        {data && !sent && (
          <div className="rounded-md border border-rule bg-white">
            <div className="border-b border-rule px-6 py-6 sm:px-8">
              <p className="text-sm font-medium text-ink-soft">{data.projectName}</p>
              <h1 className="mt-1 text-2xl font-semibold leading-snug text-ink sm:text-[28px]">
                Hi {firstName}, {data.questions.length === 1 ? "one quick question" : `${data.questions.length} quick questions`}
              </h1>
              <p className="mt-2 leading-relaxed text-ink-soft">
                Your answers go straight into the requirements document, so we can skip the follow-up meeting. Short answers are perfect.
              </p>
            </div>

            {data.questions.length === 0 ? (
              <p className="px-6 py-6 text-approve sm:px-8">You have no open questions right now. Thank you.</p>
            ) : (
              <div className="space-y-6 px-6 py-6 sm:px-8">
                {data.questions.map((q, i) => (
                  <div key={q.id}>
                    <label htmlFor={q.id} className="flex gap-3 font-serif text-[17px] leading-relaxed text-ink">
                      <span className="tabular text-muted">{i + 1}.</span>
                      <span>{q.question}</span>
                    </label>
                    <textarea
                      id={q.id}
                      value={answers[q.id] ?? ""}
                      onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                      rows={3}
                      className={`${field} mt-2`}
                    />
                  </div>
                ))}
                {error && (
                  <p role="alert" className="text-sm text-conflict">
                    {error}
                  </p>
                )}
                <button type="button" onClick={submit} disabled={sending || !Object.values(answers).some((a) => a.trim())} className={`${buttonPrimary} w-full py-3`}>
                  {sending ? "Sending..." : "Send answers"}
                </button>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
