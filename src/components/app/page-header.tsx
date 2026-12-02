import { LineReveal } from "@/components/motion/line-reveal";
import { cn } from "@/lib/utils";

type PageHeaderProps = {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
};

/** Top of every app page: mono eyebrow, large masked title, optional actions. */
export function PageHeader({ eyebrow, title, description, actions, className }: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col gap-6 pb-2 md:flex-row md:items-end md:justify-between", className)}>
      <div className="flex min-w-0 flex-col gap-4">
        {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
        <LineReveal className="text-[clamp(2.25rem,4.4vw,3.75rem)] leading-[0.98] font-normal tracking-[-0.045em] text-ink">
          {title}
        </LineReveal>
        {description ? <p className="max-w-xl text-pretty text-ink/70">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}
