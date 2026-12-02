/** Guesses a practice area slug from a question and its answer, for the "Talk to a lawyer" handoff. */
const keywords: [slug: string, words: RegExp][] = [
  ["tenancy", /\b(rent|tenan|landlord|landlady|quit notice|notice to quit|evict|recovery of premises|lease)\w*/gi],
  ["land-property", /\b(land|title|certificate of occupancy|c of o|governor'?s consent|survey|deed|plot|property)\w*/gi],
  ["employment", /\b(employ|salary|wage|sack|dismiss|redundan|workplace|contract of service|pension)\w*/gi],
  ["family", /\b(divorce|marriage|custody|child support|maintenance|separation|spouse|husband|wife)\w*/gi],
  ["wills-probate", /\b(will|inherit|estate of|probate|letters of administration|deceased|executor)\w*/gi],
  ["criminal", /\b(arrest|police|bail|charged|crime|criminal|detain|prosecut)\w*/gi],
  ["debt-recovery", /\b(debt|owe|owing|loan|repay|creditor|debtor)\w*/gi],
  ["corporate", /\b(company|business name|cac|incorporat|shareholder|director)\w*/gi],
];

export function guessPracticeArea(text: string): string | null {
  let best: { slug: string; score: number } | null = null;
  for (const [slug, re] of keywords) {
    const score = text.match(re)?.length ?? 0;
    if (score > 0 && (!best || score > best.score)) best = { slug, score };
  }
  return best?.slug ?? null;
}
