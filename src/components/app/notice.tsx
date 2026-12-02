import { cn } from "@/lib/utils";

const tones = {
  info: "border-ink/15 bg-white",
  warning: "border-sun bg-sun/25",
  success: "border-lime bg-lime/40",
  error: "border-[#b42318]/40 bg-blush/40",
} as const;

type NoticeProps = {
  tone?: keyof typeof tones;
  eyebrow?: string;
  title: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
};

/** A square banner for status messages (verification state, consent, limits). */
export function Notice({ tone = "info", eyebrow, title, children, actions, className }: NoticeProps) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={cn("flex flex-col gap-4 border p-5 sm:flex-row sm:items-center sm:justify-between", tones[tone], className)}>
      <div className="flex min-w-0 flex-col gap-1.5">
        {eyebrow ? <p className="font-mono text-[0.625rem] tracking-[0.12em] text-ink/60 uppercase">{eyebrow}</p> : null}
        <p className="text-lg leading-tight tracking-[-0.02em] text-ink">{title}</p>
        {children ? <div className="text-sm text-ink/70">{children}</div> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}
