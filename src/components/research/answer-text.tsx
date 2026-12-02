"use client";

import { Fragment } from "react";

import { cn } from "@/lib/utils";

type AnswerTextProps = {
  text: string;
  /** Citation numbers that exist for this answer; others render as plain text. */
  valid?: Set<number>;
  activeN?: number | null;
  onCite?: (n: number) => void;
  /** While streaming, markers aren't verified yet: show them muted and not clickable. */
  pending?: boolean;
  messageId: string;
};

type Block = { kind: "p"; text: string } | { kind: "ul" | "ol"; items: string[] };

/** Paragraphs and simple lists. Everything else stays plain text. */
function toBlocks(text: string): Block[] {
  const blocks: Block[] = [];
  for (const chunk of text.split(/\n{2,}/)) {
    const lines = chunk.split("\n").filter((l) => l.trim());
    if (lines.length === 0) continue;
    if (lines.every((l) => /^\s*[-*•]\s+/.test(l))) {
      blocks.push({ kind: "ul", items: lines.map((l) => l.replace(/^\s*[-*•]\s+/, "")) });
    } else if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) {
      blocks.push({ kind: "ol", items: lines.map((l) => l.replace(/^\s*\d+[.)]\s+/, "")) });
    } else {
      blocks.push({ kind: "p", text: lines.map((l) => l.replace(/^#{1,6}\s+/, "")).join("\n") });
    }
  }
  return blocks;
}

function Inline({ text, valid, activeN, onCite, pending, messageId }: AnswerTextProps) {
  const parts = text.split(/(\[\d+\]|\*\*[^*]+\*\*)/g);
  return (
    <>
      {parts.map((part, i) => {
        const cite = /^\[(\d+)\]$/.exec(part);
        if (cite) {
          const n = Number(cite[1]);
          if (pending || !valid?.has(n)) {
            return (
              <sup key={i} className="ml-0.5 font-mono text-[0.625rem] text-ink/40">
                {n}
              </sup>
            );
          }
          return (
            <sup key={i} className="ml-0.5">
              <button
                type="button"
                onClick={() => onCite?.(n)}
                aria-label={`Source ${n}`}
                aria-controls={`source-${messageId}-${n}`}
                aria-pressed={activeN === n}
                className={cn(
                  "inline-flex h-4 min-w-4 items-center justify-center px-1 font-mono text-[0.625rem] leading-none outline-none transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink",
                  activeN === n ? "bg-ink text-paper" : "bg-cobalt text-paper hover:bg-cobalt-deep",
                )}
              >
                {n}
              </button>
            </sup>
          );
        }
        const bold = /^\*\*([^*]+)\*\*$/.exec(part);
        if (bold) return <strong key={i} className="font-medium text-ink">{bold[1]}</strong>;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

/** Renders an answer with [n] citation markers as cobalt superscript buttons. */
export function AnswerText(props: AnswerTextProps) {
  return (
    <div className="flex flex-col gap-3 text-[0.9375rem] leading-relaxed text-ink/85">
      {toBlocks(props.text).map((b, i) =>
        b.kind === "p" ? (
          <p key={i} className="whitespace-pre-line">
            <Inline {...props} text={b.text} />
          </p>
        ) : b.kind === "ul" ? (
          <ul key={i} className="flex list-disc flex-col gap-1.5 pl-5 marker:text-ink/40">
            {b.items.map((item, j) => (
              <li key={j}>
                <Inline {...props} text={item} />
              </li>
            ))}
          </ul>
        ) : (
          <ol key={i} className="flex list-decimal flex-col gap-1.5 pl-5 marker:font-mono marker:text-[0.75rem] marker:text-ink/50">
            {b.items.map((item, j) => (
              <li key={j}>
                <Inline {...props} text={item} />
              </li>
            ))}
          </ol>
        ),
      )}
    </div>
  );
}
