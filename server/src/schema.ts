const stringList = { type: "array", items: { type: "string" } };

export const brdToolSchema = {
  type: "object",
  required: [
    "projectName",
    "executiveSummary",
    "objectives",
    "inScope",
    "outOfScope",
    "stakeholders",
    "requirements",
    "assumptions",
    "conflicts",
    "openQuestions"
  ],
  properties: {
    projectName: { type: "string" },
    executiveSummary: { type: "string", description: "3-5 sentences on the business problem and the intended outcome." },
    objectives: { ...stringList, description: "Measurable business objectives stated or clearly implied in the meeting." },
    inScope: stringList,
    outOfScope: stringList,
    stakeholders: {
      type: "array",
      items: {
        type: "object",
        required: ["name", "role"],
        properties: { name: { type: "string" }, role: { type: "string" } }
      }
    },
    requirements: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "type", "title", "description", "priority", "acceptanceCriteria", "owner", "sourceQuote"],
        properties: {
          id: { type: "string", description: "Sequential IDs: BR-001, BR-002, ..." },
          type: { type: "string", enum: ["functional", "non-functional", "business-rule", "constraint"] },
          title: { type: "string" },
          description: { type: "string", description: "Written as 'The system shall ...' or a clear business rule." },
          priority: { type: "string", enum: ["must", "should", "could", "wont"] },
          acceptanceCriteria: { ...stringList, description: "Testable criteria. Empty if the meeting gave none." },
          owner: { type: "string", description: "Stakeholder who raised or owns it." },
          sourceQuote: { type: "string", description: "Exact words copied verbatim from the transcript that support this requirement." }
        }
      }
    },
    assumptions: stringList,
    conflicts: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "description", "stakeholders", "relatedRequirementIds"],
        properties: {
          id: { type: "string", description: "C-001, C-002, ..." },
          description: { type: "string" },
          stakeholders: stringList,
          relatedRequirementIds: stringList
        }
      }
    },
    openQuestions: {
      type: "array",
      items: {
        type: "object",
        required: ["id", "question", "askStakeholder", "reason", "relatedRequirementIds"],
        properties: {
          id: { type: "string", description: "Q-001, Q-002, ..." },
          question: { type: "string", description: "One specific question that can be answered in a short message, without a meeting." },
          askStakeholder: { type: "string" },
          reason: { type: "string", enum: ["vague", "missing-detail", "conflict", "assumption"] },
          relatedRequirementIds: stringList
        }
      }
    }
  }
} as const;
