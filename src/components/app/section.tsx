import { cn } from "@/lib/utils";

type SectionProps = {
  index: number;
  label: string;
  /** Visible heading under the eyebrow (optional). */
  title?: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  id?: string;
};

/** A numbered page section: "[01] Label" with a top hairline, like the landing page. */
export function Section({ index, label, title, description, actions, children, className, id }: SectionProps) {
  const headingId = id ? `${id}-title` : undefined;
  return (
    <section id={id} aria-labelledby={headingId} aria-label={headingId ? undefined : label} className={cn("border-t border-ink/10 pt-4", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex min-w-0 flex-col gap-3">
          <p className="eyebrow">
            [{String(index).padStart(2, "0")}] {label}
          </p>
          {title ? (
            <h2 id={headingId} className="text-[clamp(1.5rem,2.4vw,2rem)] leading-none tracking-[-0.04em] text-ink">
              {title}
            </h2>
          ) : null}
          {description ? <p className="max-w-xl text-sm text-ink/65">{description}</p> : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      <div className="mt-6">{children}</div>
    </section>
  );
}
