import { z } from "zod";
const text = z.string().max(3000);
const fact = z.object({ text, references: z.array(z.number().int().positive()).max(30) });
export const caseSummarySchema = z.object({
  parties: text, court: text, date: text,
  issues: z.array(fact).max(20), holding: z.array(fact).max(20), ratio: z.array(fact).max(20),
  keyParagraphs: z.array(fact).max(20), statutesCited: z.array(fact).max(30),
});
export type CaseSummary = z.infer<typeof caseSummarySchema>;
export type SourceParagraph = { number: number; text: string };
/** Extract only paragraph numbers present at line starts; never invent numbers for an upload. */
export function sourceParagraphs(text: string): SourceParagraph[] {
  const matches = [...text.matchAll(/^\s*(?:\[(\d{1,5})\]|(\d{1,5})[.)])\s+(.+)/gm)];
  return matches.map((m, i) => ({ number: Number(m[1] ?? m[2]), text: text.slice((m.index ?? 0) + m[0].indexOf(m[3]), matches[i + 1]?.index ?? text.length).trim() }));
}
/** Claims without a real source paragraph are dropped, including invalid inline references. */
export function checkSummary(summary: CaseSummary, paragraphs: SourceParagraph[]): CaseSummary {
  const valid = new Set(paragraphs.map(p => p.number));
  const clean = (value: string) => value.replace(/\[(\d+)\]|\b(?:paragraph|para\.?)\s+(\d+)\b/gi, (match, a, b) => valid.has(Number(a ?? b)) ? match : "").trim();
  const facts = (items: z.infer<typeof fact>[]) => items.map(item => ({ text: clean(item.text), references: [...new Set(item.references.filter(n => valid.has(n)))] })).filter(item => item.references.length && item.text);
  return { parties: clean(summary.parties), court: clean(summary.court), date: clean(summary.date), issues: facts(summary.issues), holding: facts(summary.holding), ratio: facts(summary.ratio), keyParagraphs: facts(summary.keyParagraphs), statutesCited: facts(summary.statutesCited) };
}
