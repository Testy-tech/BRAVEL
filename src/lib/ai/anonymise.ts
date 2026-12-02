/**
 * Anonymisation before text goes to the LLM (CLAUDE.md guardrail).
 * Pure and synchronous so scripts can test it. The returned map stays on the server for the
 * length of one request: it is never sent to Claude and never stored.
 *
 * Regex-based, so it is a best effort: it will miss some names (see docs/progress.md, Known limits).
 */

export type AnonymiseResult = { text: string; map: Record<string, string>; counts: Record<string, number> };

type Kind = "EMAIL" | "PHONE" | "ADDRESS" | "NAME";

const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+/g;
// Nigerian mobiles (+234 / 234 / 0, then 7/8/9 + 0/1) and other international numbers (+CC …).
const PHONE_NG = /(?<![\w+])(?:\+?234[\s-]?|0)[789][01]\d(?:[\s-]?\d){7}(?!\d)/g;
const PHONE_INTL = /(?<![\w])\+\d{1,3}(?:[\s-]?\(?\d+\)?){2,6}(?=\D|$)/g;
// Full words end at a word boundary; abbreviations may take their own full stop ("St."), so a
// sentence's full stop after "Street" stays in the text.
const STREET_WORDS = String.raw`(?:Street|Road|Avenue|Close|Crescent|Way|Estate|Lane|Drive|Boulevard)\b|(?:St|Rd|Ave|Cres|Ln|Dr|Blvd)\b\.?`;
// "12 Adeola Odeku Street", "4B, Admiralty Way", "No. 7 Bode Thomas St."
const ADDRESS = new RegExp(
  String.raw`\b(?:No\.?\s*)?\d{1,5}[A-Za-z]?,?\s+(?:[A-Z][A-Za-z'’-]*\s+){1,4}(?:${STREET_WORDS})`,
  "g",
);
const TITLE = String.raw`(?:Mr|Mrs|Ms|Miss|Mister|Madam|Chief|Dr|Barr|Barrister|Prof|Professor|Alhaji|Alhaja|Engr|Pastor|Rev|Hon|Sir|Lady)`;
// "Mr Adebayo", "Chief (Mrs) Ngozi Okafor", "Dr. Bello"
const TITLED_NAME = new RegExp(String.raw`\b${TITLE}\.?(?:\s*\((?:Mrs|Mr|Dr)\.?\))?\s+((?:[A-Z][a-zA-Z'’-]+)(?:\s+[A-Z][a-zA-Z'’-]+){0,2})`, "g");
// "my name is Tunde Bakare", "my landlord, Mr Okafor" (title handled above), "my landlord Emeka"
const CUED_NAME =
  /\b(?:my name is|i am called|i'm called|my (?:landlord|landlady|tenant|employer|boss|husband|wife|brother|sister|neighbour|neighbor|uncle|aunt|father|mother|son|daughter|ex)(?:'s name)?(?: is)?,?)\s+((?:[A-Z][a-zA-Z'’-]+)(?:\s+[A-Z][a-zA-Z'’-]+){0,2})/gi;

// Capitalised words that follow a cue but are not names.
const NOT_NAMES = new Set(
  "I The A An He She They It We You His Her Their Our My Mr Mrs Ms Dr Chief Lagos Nigeria Abuja Monday Tuesday Wednesday Thursday Friday Saturday Sunday January February March April May June July August September October November December Street Road Avenue Estate Court Section Act Law State Federal Government Company Limited Ltd Plc Bank".split(
    " ",
  ),
);

class Anonymiser {
  private byOriginal = new Map<string, string>();
  readonly map: Record<string, string> = {};
  readonly counts: Record<string, number> = {};

  placeholder(kind: Kind, original: string): string {
    const key = `${kind}:${original.toLowerCase().replace(/\s+/g, " ").trim()}`;
    const existing = this.byOriginal.get(key);
    if (existing) return existing;
    this.counts[kind] = (this.counts[kind] ?? 0) + 1;
    const token = `[${kind}_${this.counts[kind]}]`;
    this.byOriginal.set(key, token);
    this.map[token] = original;
    return token;
  }
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Trims trailing words that aren't names ("Okafor Street" is handled as an address first). */
function cleanName(raw: string): string | null {
  const words = raw.split(/\s+/).filter((w) => !NOT_NAMES.has(w));
  return words.length ? words.join(" ") : null;
}

export function anonymise(input: string, opts: { userName?: string | null } = {}): AnonymiseResult {
  const a = new Anonymiser();
  let text = input;

  text = text.replace(EMAIL, (m) => a.placeholder("EMAIL", m));
  text = text.replace(PHONE_NG, (m) => a.placeholder("PHONE", m));
  text = text.replace(PHONE_INTL, (m) => (m.replace(/\D/g, "").length >= 8 ? a.placeholder("PHONE", m) : m));
  text = text.replace(ADDRESS, (m) => a.placeholder("ADDRESS", m));

  // Names found by title or cue; each one is then replaced everywhere it occurs.
  const names = new Set<string>();
  for (const re of [TITLED_NAME, CUED_NAME]) {
    for (const match of text.matchAll(re)) {
      const name = cleanName(match[1]);
      if (name && !name.startsWith("[")) names.add(name);
    }
  }
  // The user's own name and each part of it (3+ letters).
  const own = (opts.userName ?? "").trim();
  if (own) {
    names.add(own);
    for (const part of own.split(/\s+/)) if (part.length >= 3) names.add(part);
  }
  // Longest first, so "Ngozi Okafor" is replaced before "Ngozi".
  for (const name of [...names].sort((x, y) => y.length - x.length)) {
    const re = new RegExp(String.raw`(?<![\w\[])${escapeRegex(name)}(?![\w\]])`, "gi");
    text = text.replace(re, (m) => a.placeholder("NAME", m));
  }

  return { text, map: a.map, counts: a.counts };
}

/** Puts the originals back into text written about the anonymised version. */
export function deanonymise(text: string, map: Record<string, string>): string {
  return text.replace(/\[(?:EMAIL|PHONE|ADDRESS|NAME)_\d+\]/g, (token) => map[token] ?? token);
}
