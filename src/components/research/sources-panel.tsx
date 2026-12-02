"use client";

import Link from "next/link";

import { SourceCredit } from "@/components/legal/source-credit";
import { Reveal } from "@/components/motion/reveal";
import { routes } from "@/config/site";
import type { ChatMessageView } from "@/lib/chat";
import { cn } from "@/lib/utils";

type SourcesPanelProps = { message: ChatMessageView; activeN: number | null; compact?: boolean };

/** The passages one answer cites: label, expandable excerpt, source credit and a library link. */
export function SourcesPanel({ message, activeN, compact = false }: SourcesPanelProps) {
  const idPrefix = compact ? "inline-source" : "source";
  return (
    <Reveal key={message.id} on="mount" stagger={0.05} as="ol" className={cn("flex flex-col", compact ? "gap-1" : "divide-y divide-ink/10")}>
      {message.citations.map((c) => {
        const active = activeN === c.n;
        return (
          <li key={c.n}>
            <details
              id={`${idPrefix}-${message.id}-${c.n}`}
              tabIndex={-1}
              open={active || undefined}
              className={cn(
                "group outline-none transition-colors duration-500",
                compact ? "border border-ink/10 bg-paper" : "px-4 py-3",
                active && (compact ? "border-cobalt" : "bg-lime/30"),
              )}
            >
              <summary className={cn("flex cursor-pointer list-none items-start gap-3 outline-none focus-visible:outline-2 focus-visible:outline-cobalt [&::-webkit-details-marker]:hidden", compact && "px-3 py-2")}>
                <span className={cn("mt-0.5 flex h-4 min-w-4 shrink-0 items-center justify-center px-1 font-mono text-[0.625rem]", active ? "bg-ink text-paper" : "bg-cobalt text-paper")}>
                  {c.n}
                </span>
                <span className="flex min-w-0 flex-col gap-0.5">
                  <span className="text-sm text-ink">{c.label}</span>
                  <span className="truncate font-mono text-[0.625rem] tracking-[0.06em] text-ink/50 uppercase">
                    {c.jurisdictionLabel}
                    {c.status !== "in_force" && c.status !== "unknown" ? ` · ${c.status}` : ""}
                  </span>
                </span>
              </summary>
              <div className={cn("mt-3 flex flex-col gap-3", compact && "mt-0 border-t border-ink/10 px-3 py-3")}>
                <p className="text-[0.8125rem] leading-relaxed whitespace-pre-line text-ink/80">
                  {c.excerpt}
                  {c.excerpt.length >= 1200 ? "…" : ""}
                </p>
                <SourceCredit sourceName={c.sourceName} licence={c.licence} sourceUrl={c.sourceUrl} />
                <Link
                  href={`${routes.library}/${c.documentSlug}#chunk-${c.chunkId}`}
                  className="w-fit text-[0.8125rem] text-cobalt underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-cobalt"
                >
                  Open in the library
                </Link>
              </div>
            </details>
          </li>
        );
      })}
    </Reveal>
  );
}
