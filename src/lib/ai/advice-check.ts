/**
 * Client mode post-check: rewrites advice phrasing into general-information phrasing.
 * Pure, so scripts can test it. Returns the hits so the server can log them.
 */
const rules: [RegExp, string][] = [
  [/\byou should(?: definitely| probably| really)?\b/gi, "it is generally advisable to"],
  [/\byou must\b/gi, "the law generally requires a person to"],
  [/\bI (?:would )?(?:strongly )?(?:advise|recommend)(?: that)? you(?: to)?\b/gi, "a common step is to"],
  [/\bI (?:would )?(?:strongly )?(?:advise|recommend)\b/gi, "a common step is"],
  [/\byour best (?:option|course of action|bet) is(?: to)?\b/gi, "one option people in this position consider is to"],
  [/\bmy advice is(?: to)?\b/gi, "a common step is to"],
];

export function checkAdvice(text: string): { text: string; hits: string[] } {
  const hits: string[] = [];
  let out = text;
  for (const [re, replacement] of rules) {
    out = out.replace(re, (match, offset: number, whole: string) => {
      hits.push(match);
      // Keep sentence case: capitalise when the match starts a sentence.
      const before = whole.slice(Math.max(0, offset - 2), offset);
      const startsSentence = offset === 0 || /[.!?]\s$|\n$/.test(before) || /^\s*$/.test(before);
      return startsSentence ? replacement.charAt(0).toUpperCase() + replacement.slice(1) : replacement;
    });
  }
  return { text: out, hits };
}
