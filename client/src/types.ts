export type RequirementType = "functional" | "non-functional" | "business-rule" | "constraint";
export type Priority = "must" | "should" | "could" | "wont";

export interface Stakeholder {
  name: string;
  role: string;
}

export interface Requirement {
  id: string;
  type: RequirementType;
  title: string;
  description: string;
  priority: Priority;
  acceptanceCriteria: string[];
  owner: string;
  sourceQuote: string;
  verified?: boolean;
  addedBy?: string;
}

export interface OpenQuestion {
  id: string;
  question: string;
  askStakeholder: string;
  reason: "vague" | "missing-detail" | "conflict" | "assumption";
  relatedRequirementIds: string[];
}

export interface Conflict {
  id: string;
  description: string;
  stakeholders: string[];
  relatedRequirementIds: string[];
}

export interface BrdDraft {
  projectName: string;
  executiveSummary: string;
  objectives: string[];
  inScope: string[];
  outOfScope: string[];
  stakeholders: Stakeholder[];
  requirements: Requirement[];
  assumptions: string[];
  conflicts: Conflict[];
  openQuestions: OpenQuestion[];
}

export type Provider = "gemini" | "claude" | "demo";

export interface StakeholderLink {
  name: string;
  token: string;
  email: string;
}

export interface Answer {
  questionId: string;
  stakeholder: string;
  question: string;
  answer: string;
  source: "link" | "reply";
  receivedAt: string;
  merged: boolean;
}

export interface BrdVersion {
  version: number;
  brd: BrdDraft;
  createdAt: string;
  changeSummary: string[];
  verifiedCount: number;
  unverifiedCount: number;
}

export interface Project {
  id: string;
  ownerId: string;
  expiresAt?: string;
  name: string;
  createdAt: string;
  updatedAt: string;
  provider: Provider;
  transcript: string;
  links: StakeholderLink[];
  answers: Answer[];
  versions: BrdVersion[];
}

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: string;
  version: number;
  requirements: number;
  openQuestions: number;
  pendingAnswers: number;
}

export interface AnswerPageData {
  projectName: string;
  stakeholder: string;
  questions: { id: string; question: string; answer: string }[];
}

export type Role = "admin" | "member" | "demo";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  passwordHash: string;
  createdAt: string;
  expiresAt?: string;
}

export type PublicUser = Pick<User, "id" | "name" | "email" | "role">;

export interface Invite {
  id: string;
  createdBy: string;
  createdAt: string;
  usedBy?: string;
  usedAt?: string;
}

export interface SessionInfo {
  authRequired: boolean;
  user: PublicUser | null;
}
