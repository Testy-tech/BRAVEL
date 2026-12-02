import { cn } from "@/lib/utils";

const tones = {
  lime: "bg-lime text-ink",
  sun: "bg-sun text-ink",
  blush: "bg-blush text-ink",
  lilac: "bg-lilac text-ink",
  paper: "bg-paper-deep text-ink/70",
  ink: "bg-ink text-paper",
  cobalt: "bg-cobalt text-paper",
  outline: "border border-ink/20 text-ink/70",
} as const;

export type StatusTone = keyof typeof tones;

type StatusTagProps = { children: React.ReactNode; tone?: StatusTone; className?: string };

/** Square, monospaced status chip, e.g. PENDING, VERIFIED, SOON. */
export function StatusTag({ children, tone = "paper", className }: StatusTagProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center gap-1.5 px-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.1em] whitespace-nowrap uppercase",
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
