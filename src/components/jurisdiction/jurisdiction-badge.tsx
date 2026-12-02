import Link from "next/link";

import { JurisdictionIcon } from "@/components/marketing/icons";
import { routes } from "@/config/site";
import { cn } from "@/lib/utils";

type JurisdictionBadgeProps = {
  label: string | null;
  className?: string;
  /** Plain chip without the link to Settings (e.g. inside an answer). */
  static?: boolean;
};

/** Shows the active jurisdiction as a square mono chip; clicking it opens Settings. */
export function JurisdictionBadge({ label, className, static: isStatic = false }: JurisdictionBadgeProps) {
  const text = label ?? "Choose jurisdiction";
  const cls = cn(
    "inline-flex h-7 max-w-full items-center gap-1.5 border border-ink/15 bg-white px-2 font-mono text-[0.625rem] tracking-[0.08em] text-ink uppercase outline-none",
    !isStatic && "transition-colors hover:border-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt",
    className,
  );
  const inner = (
    <>
      <JurisdictionIcon className="size-3.5 shrink-0" />
      <span className="truncate">{text}</span>
    </>
  );
  if (isStatic) {
    return (
      <span className={cls} aria-label={label ? `Jurisdiction: ${label}` : undefined}>
        {inner}
      </span>
    );
  }
  return (
    <Link
      href={routes.settings}
      aria-label={label ? `Jurisdiction: ${label}. Change in Settings` : "Choose a jurisdiction in Settings"}
      title="Change jurisdiction in Settings"
      className={cls}
    >
      {inner}
    </Link>
  );
}
