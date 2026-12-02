import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

export type TimelineEvent = { at: string; label: string; detail?: string; tone?: "done" | "now" | "future" };

/** A vertical mono timeline: past events in ink, the next step highlighted, the future muted. */
export function Timeline({ events, label }: { events: TimelineEvent[]; label: string }) {
  return (
    <ol aria-label={label} className="relative flex flex-col gap-0 border-l border-ink/15 pl-6">
      {events.map((e, i) => (
        <li key={`${e.at}-${i}`} className="relative pb-6 last:pb-0">
          <span
            aria-hidden="true"
            className={cn(
              "absolute top-1 -left-[1.8125rem] size-2.5",
              e.tone === "now" ? "bg-cobalt" : e.tone === "future" ? "border border-ink/30 bg-paper" : "bg-ink",
            )}
          />
          <p className="font-mono text-[0.625rem] tracking-[0.08em] text-ink/50 uppercase">{formatDateTime(e.at)}</p>
          <p className={cn("mt-1 text-[0.9375rem]", e.tone === "future" ? "text-ink/50" : "text-ink")}>{e.label}</p>
          {e.detail ? <p className="mt-0.5 text-sm text-ink/60">{e.detail}</p> : null}
        </li>
      ))}
    </ol>
  );
}
