import type { AnswerPageData, Project, ProjectSummary, PublicUser, SessionInfo } from "../types";

export interface InviteRow {
  code: string;
  createdAt: string;
  usedAt: string | null;
  usedBy: string | null;
}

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
  session: () => request<SessionInfo>("/api/session"),
  signIn: (email: string, password: string) => send<PublicUser>("POST", "/api/login", { email, password }),
  register: (name: string, email: string, password: string, inviteCode: string) =>
    send<PublicUser>("POST", "/api/register", { name, email, password, inviteCode }),
  startDemo: () => send<PublicUser>("POST", "/api/demo", {}),
  signOut: () => send<{ ok: boolean }>("POST", "/api/logout", {}),
  listInvites: () => request<InviteRow[]>("/api/invites"),
  createInvite: () => send<{ code: string }>("POST", "/api/invites", {}),
  deleteInvite: (code: string) => send<{ ok: boolean }>("DELETE", `/api/invites/${code}`, {}),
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
