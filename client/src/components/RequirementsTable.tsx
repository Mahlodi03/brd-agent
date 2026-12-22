import type { Priority, Requirement, RequirementType } from "../types";

const priorityLabel: Record<Priority, string> = {
  must: "Must",
  should: "Should",
  could: "Could",
  wont: "Won't"
};

const priorityTone: Record<Priority, string> = {
  must: "text-ink",
  should: "text-ink-soft",
  could: "text-muted",
  wont: "text-muted line-through"
};

const typeLabel: Record<RequirementType, string> = {
  functional: "Functional",
  "non-functional": "Non-functional",
  "business-rule": "Business rule",
  constraint: "Constraint"
};

export function RequirementsTable({ requirements }: { requirements: Requirement[] }) {
  if (!requirements.length) return <p className="font-serif text-muted">No requirements were found in this meeting.</p>;

  return (
    <ol className="divide-y divide-rule border-y border-rule">
      {requirements.map((r) => (
        <li key={r.id} id={r.id} className="grid gap-x-6 gap-y-2 py-5 sm:grid-cols-[96px_minmax(0,1fr)]">
          <div className="flex items-baseline gap-3 sm:block">
            <div className="tabular text-sm font-semibold text-ink">{r.id}</div>
            <div className={`text-sm font-medium sm:mt-1 ${priorityTone[r.priority]}`}>{priorityLabel[r.priority]}</div>
            <div className={`text-xs font-medium sm:mt-2 ${r.addedBy ? "text-ink-soft" : r.verified ? "text-approve" : "text-attention"}`}>
              {r.addedBy ? "Added by hand" : r.verified ? "✓ Verified" : "Check quote"}
            </div>
          </div>

          <div>
            <h4 className="font-semibold text-ink">{r.title}</h4>
            <p className="mt-1 font-serif text-[16px] leading-relaxed text-ink">{r.description}</p>

            {r.acceptanceCriteria.length > 0 ? (
              <ul className="mt-3 space-y-1 font-serif text-[15px] leading-relaxed text-ink-soft">
                {r.acceptanceCriteria.map((c) => (
                  <li key={c} className="flex gap-2">
                    <span aria-hidden="true" className="text-approve">
                      ✓
                    </span>
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-3 text-sm text-attention">No acceptance criteria yet.</p>
            )}

            {r.addedBy ? (
              <p className="mt-3 text-xs text-muted">
                Added by {r.addedBy}. Owner: {r.owner || "not set"}, {typeLabel[r.type].toLowerCase()}
              </p>
            ) : (
              <figure className="mt-3 border-l-2 border-rule pl-3">
                <blockquote className="font-serif text-[15px] italic leading-relaxed text-ink-soft">“{r.sourceQuote}”</blockquote>
                <figcaption className="mt-1 text-xs text-muted">
                  {r.owner}, {typeLabel[r.type].toLowerCase()}
                </figcaption>
              </figure>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
