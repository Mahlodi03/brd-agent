import type { Answer, BrdDraft, OpenQuestion } from "./types.js";

export const demoBrd: BrdDraft = {
  projectName: "Coffee Shop Loyalty App",
  executiveSummary:
    "Regular customers are moving to a competitor that offers a points card. The business will launch a loyalty programme that rewards repeat visits, integrates with the existing POS and works in stores with unreliable connectivity. Success means more frequent return visits without slowing down service at the till.",
  objectives: [
    "Increase repeat visits from regular customers",
    "Reduce customer loss to competitors with loyalty programmes",
    "Give managers weekly visibility of points issued and redeemed per store"
  ],
  inScope: ["Points earning and redemption", "POS integration", "Offline capture at the till", "Birthday SMS voucher with consent", "Weekly store reports"],
  outOfScope: ["Online ordering"],
  stakeholders: [
    { name: "Thandi Mokoena", role: "Operations Manager, project sponsor" },
    { name: "Ruan Botha", role: "IT Lead" },
    { name: "Lerato Dlamini", role: "Marketing Manager" },
    { name: "Sipho Ndlovu", role: "Store Manager, Rosebank" }
  ],
  requirements: [
    {
      id: "BR-001",
      type: "business-rule",
      title: "Points earning rate",
      description: "Customers shall earn one point for every R10 spent.",
      priority: "must",
      acceptanceCriteria: ["A R45 purchase earns 4 points", "Points appear on the customer's balance after the transaction"],
      owner: "Lerato Dlamini",
      sourceQuote: "customers must earn one point for every R10 they spend"
    },
    {
      id: "BR-002",
      type: "business-rule",
      title: "Free coffee reward",
      description: "Customers shall be able to redeem ten points for a free coffee.",
      priority: "must",
      acceptanceCriteria: ["Redeeming deducts 10 points", "Redemption is blocked when the balance is below 10"],
      owner: "Lerato Dlamini",
      sourceQuote: "Ten points gets them a free coffee"
    },
    {
      id: "BR-003",
      type: "non-functional",
      title: "Fast scanning at the till",
      description: "Scanning the loyalty card or app shall not noticeably slow down transactions.",
      priority: "must",
      acceptanceCriteria: [],
      owner: "Sipho Ndlovu",
      sourceQuote: "Scanning the card or app should be quick"
    },
    {
      id: "BR-004",
      type: "functional",
      title: "POS integration",
      description: "The system shall integrate with the existing POS through its API.",
      priority: "must",
      acceptanceCriteria: ["Points are awarded automatically from POS transaction data"],
      owner: "Ruan Botha",
      sourceQuote: "The POS has an API, so yes"
    },
    {
      id: "BR-005",
      type: "constraint",
      title: "No card details stored",
      description: "The loyalty system shall not store payment card details.",
      priority: "must",
      acceptanceCriteria: ["No card numbers exist in the loyalty database or logs"],
      owner: "Ruan Botha",
      sourceQuote: "we must not store card details anywhere in the loyalty system"
    },
    {
      id: "BR-006",
      type: "functional",
      title: "Birthday SMS voucher",
      description: "The system shall send opted-in customers a birthday voucher by SMS.",
      priority: "should",
      acceptanceCriteria: ["Only customers with marketing consent receive the SMS"],
      owner: "Lerato Dlamini",
      sourceQuote: "We also want to send customers a birthday voucher by SMS"
    },
    {
      id: "BR-007",
      type: "constraint",
      title: "POPIA consent",
      description: "Customers shall explicitly opt in before date of birth, phone number or marketing messages are stored or sent.",
      priority: "must",
      acceptanceCriteria: ["Consent is recorded with a timestamp", "Customers can withdraw consent"],
      owner: "Ruan Botha",
      sourceQuote: "Customers must opt in to marketing messages"
    },
    {
      id: "BR-008",
      type: "non-functional",
      title: "Quick sign-up",
      description: "Customer sign-up shall take under one minute.",
      priority: "should",
      acceptanceCriteria: ["Median sign-up time in testing is under 60 seconds"],
      owner: "Lerato Dlamini",
      sourceQuote: "Sign-up should take under a minute"
    },
    {
      id: "BR-009",
      type: "functional",
      title: "Offline point capture",
      description: "The till app shall queue transactions when offline and sync them when the connection returns.",
      priority: "must",
      acceptanceCriteria: ["Points captured offline appear on the balance after sync", "No transactions are lost or duplicated"],
      owner: "Sipho Ndlovu",
      sourceQuote: "Staff need to be able to capture points even when the network is down"
    },
    {
      id: "BR-010",
      type: "functional",
      title: "Weekly store report",
      description: "Managers shall see a weekly report of points issued and redeemed per store.",
      priority: "should",
      acceptanceCriteria: [],
      owner: "Thandi Mokoena",
      sourceQuote: "managers should be able to see a weekly report of points issued and redeemed per store"
    },
    {
      id: "BR-011",
      type: "functional",
      title: "Staff sign-up leaderboard",
      description: "The system could show a leaderboard of staff who sign up the most customers.",
      priority: "could",
      acceptanceCriteria: [],
      owner: "Sipho Ndlovu",
      sourceQuote: "Could we have a leaderboard for staff who sign up the most customers"
    },
    {
      id: "BR-012",
      type: "business-rule",
      title: "Points expiry",
      description: "Points shall expire after twelve months of inactivity.",
      priority: "should",
      acceptanceCriteria: [],
      owner: "Thandi Mokoena",
      sourceQuote: "Points should expire after twelve months of inactivity"
    }
  ],
  assumptions: ["The existing POS API exposes transaction amounts per customer", "An SMS provider will be available for birthday vouchers"],
  conflicts: [
    {
      id: "C-001",
      description: "Marketing wants launch before the December holidays; IT estimates February is realistic.",
      stakeholders: ["Lerato Dlamini", "Ruan Botha"],
      relatedRequirementIds: ["BR-004", "BR-009"]
    },
    {
      id: "C-002",
      description: "Finance (via Thandi) wants points to expire after 12 months of inactivity; Marketing wants points never to expire.",
      stakeholders: ["Thandi Mokoena", "Lerato Dlamini"],
      relatedRequirementIds: ["BR-012"]
    }
  ],
  openQuestions: [
    {
      id: "Q-001",
      question: "What is the maximum extra time, in seconds, that scanning a loyalty card may add to a transaction?",
      askStakeholder: "Sipho Ndlovu",
      reason: "vague",
      relatedRequirementIds: ["BR-003"]
    },
    {
      id: "Q-002",
      question: "Should we target a reduced-scope December launch, or the full scope in February?",
      askStakeholder: "Thandi Mokoena",
      reason: "conflict",
      relatedRequirementIds: ["BR-004", "BR-009"]
    },
    {
      id: "Q-003",
      question: "Should points expire after 12 months of inactivity, or never expire?",
      askStakeholder: "Thandi Mokoena",
      reason: "conflict",
      relatedRequirementIds: ["BR-012"]
    },
    {
      id: "Q-004",
      question: "Do we need a physical loyalty card in addition to the app for customers who won't download it?",
      askStakeholder: "Thandi Mokoena",
      reason: "missing-detail",
      relatedRequirementIds: []
    },
    {
      id: "Q-005",
      question: "What should the weekly report include beyond points issued and redeemed, and who receives it?",
      askStakeholder: "Thandi Mokoena",
      reason: "missing-detail",
      relatedRequirementIds: ["BR-010"]
    }
  ]
};

export function demoReply(questions: OpenQuestion[], reply: string) {
  const parts = reply
    .split(/^\s*\d+[.)]\s*/m)
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length > 1 || /^\s*\d+[.)]/.test(reply)) {
    return questions.slice(0, parts.length).map((q, i) => ({ questionId: q.id, answer: parts[i] }));
  }
  return questions.length ? [{ questionId: questions[0].id, answer: reply.trim() }] : [];
}

export function demoMerge(current: BrdDraft, answers: Answer[]) {
  const brd: BrdDraft = structuredClone(current);
  const changeSummary: string[] = [];

  for (const answer of answers) {
    const question = brd.openQuestions.find((q) => q.id === answer.questionId);
    if (!question) continue;

    for (const id of question.relatedRequirementIds) {
      const requirement = brd.requirements.find((r) => r.id === id);
      if (!requirement) continue;
      requirement.acceptanceCriteria.push(`Confirmed by ${answer.stakeholder}: ${answer.answer}`);
      changeSummary.push(`${id}: added acceptance criterion from ${answer.stakeholder}'s answer to ${question.id}`);
    }

    if (question.reason === "conflict") {
      const resolved = brd.conflicts.filter((c) => c.relatedRequirementIds.some((id) => question.relatedRequirementIds.includes(id)));
      brd.conflicts = brd.conflicts.filter((c) => !resolved.includes(c));
      resolved.forEach((c) => changeSummary.push(`${c.id}: resolved by ${answer.stakeholder}`));
    }

    brd.openQuestions = brd.openQuestions.filter((q) => q.id !== question.id);
    changeSummary.push(`${question.id}: answered and closed`);
  }

  return { brd, changeSummary };
}
