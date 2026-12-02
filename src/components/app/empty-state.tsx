import { cn } from "@/lib/utils";

type EmptyStateProps = {
  art?: React.ReactNode;
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
};

/** Small illustration, one line of explanation and one action. */
export function EmptyState({ art, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("grid items-center gap-6 border border-ink/10 bg-paper p-6 lg:p-8", art && "sm:grid-cols-[10rem_1fr]", className)}>
      {art ? <div aria-hidden="true" className="aspect-square w-32 overflow-hidden sm:w-40">{art}</div> : null}
      <div className="flex flex-col items-start gap-3">
        <p className="text-xl leading-tight tracking-[-0.03em] text-ink">{title}</p>
        {description ? <p className="max-w-lg text-sm text-ink/65">{description}</p> : null}
        {action ? <div className="mt-2">{action}</div> : null}
      </div>
    </div>
  );
}
