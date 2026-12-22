import type { BrdDraft } from "./types.js";

const normalize = (text: string) =>
  text
    .toLowerCase()
    .replace(/[“”"‘’'`]/g, "")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();

export function verifyQuotes(brd: BrdDraft, transcript: string) {
  const source = normalize(transcript);
  let verifiedCount = 0;

  const requirements = brd.requirements.map((req) => {
    if (req.addedBy) return { ...req, verified: false };
    const quote = normalize(req.sourceQuote);
    const verified = quote.length > 0 && source.includes(quote);
    if (verified) verifiedCount++;
    return { ...req, verified };
  });

  return {
    brd: { ...brd, requirements },
    verifiedCount,
    unverifiedCount: requirements.filter((r) => !r.addedBy).length - verifiedCount
  };
}
