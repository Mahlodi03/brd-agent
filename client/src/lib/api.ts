import type { AnswerPageData, Project, ProjectSummary } from "../types";

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers }
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Something went wrong.");
  return data;
}

const send = <T>(method: string, url: string, body: unknown) => request<T>(url, { method, body: JSON.stringify(body) });

export const api = {
  session: () => request<{ authRequired: boolean; signedIn: boolean }>("/api/session"),
  signIn: (password: string) => send<{ ok: boolean }>("POST", "/api/login", { password }),
  signOut: () => send<{ ok: boolean }>("POST", "/api/logout", {}),
  analyze: (transcript: string, projectName: string) => send<Project>("POST", "/api/analyze", { transcript, projectName }),
  listProjects: () => request<ProjectSummary[]>("/api/projects"),
  getProject: (id: string) => request<Project>(`/api/projects/${id}`),
  setEmail: (id: string, name: string, email: string) => send<Project>("PUT", `/api/projects/${id}/links`, { name, email }),
  pasteReply: (id: string, stakeholder: string, reply: string) =>
    send<{ project: Project; saved: number }>("POST", `/api/projects/${id}/replies`, { stakeholder, reply }),
  merge: (id: string) => send<Project>("POST", `/api/projects/${id}/merge`, {}),
  getAnswerPage: (token: string) => request<AnswerPageData>(`/api/answer/${token}`),
  submitAnswers: (token: string, answers: { questionId: string; answer: string }[]) =>
    send<{ saved: number }>("POST", `/api/answer/${token}`, { answers })
};
