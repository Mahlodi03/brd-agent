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

export interface AnalyzeResult {
  brd: BrdDraft;
  mode: "live" | "demo";
  provider: Provider;
  verifiedCount: number;
  unverifiedCount: number;
}
