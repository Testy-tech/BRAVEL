/**
 * Citation check (pure, no I/O, so scripts can test it).
 * The model cites passages as [n]. Every marker must map to a passage we actually sent; anything
 * else is removed. Groups like [1, 3] or [1-2] are expanded and re-written as [1][3].
 */
export type CitationCheck = { text: string; used: number[]; removed: number[] };

const MARKER = /\[(\d+(?:\s*[,–-]\s*\d+)*)\]/g;

function expand(group: string): number[] {
  const out: number[] = [];
  for (const part of group.split(",")) {
    const range = part.split(/[–-]/).map((x) => Number.parseInt(x.trim(), 10));
    if (range.length === 2 && range.every(Number.isFinite) && range[1] >= range[0] && range[1] - range[0] < 20) {
      for (let i = range[0]; i <= range[1]; i++) out.push(i);
    } else if (Number.isFinite(range[0])) {
      out.push(range[0]);
    }
  }
  return out;
}

export function checkCitations(text: string, passageCount: number): CitationCheck {
  const used = new Set<number>();
  const removed = new Set<number>();
  const cleaned = text.replace(MARKER, (_match, group: string) => {
    const valid: number[] = [];
    for (const n of expand(group)) {
      if (n >= 1 && n <= passageCount) {
        valid.push(n);
        used.add(n);
      } else {
        removed.add(n);
      }
    }
    return [...new Set(valid)].map((n) => `[${n}]`).join("");
  });
  return {
    // Tidy spaces left where a marker was dropped, e.g. "law [9]." -> "law."
    text: cleaned.replace(/[ \t]+([.,;:])/g, "$1").replace(/[ \t]{2,}/g, " ").trim(),
    used: [...used].sort((a, b) => a - b),
    removed: [...removed].sort((a, b) => a - b),
  };
}

/** Removes [n] markers, e.g. from earlier answers sent back as history (their numbers are stale). */
export function stripCitationMarkers(text: string): string {
  return text.replace(MARKER, "").replace(/[ \t]+([.,;:])/g, "$1");
}
