import Link from "next/link";

import { ArrowRightIcon } from "@/components/marketing/icons";
import { cn } from "@/lib/utils";

/** A list of rows separated by hairlines. */
export function DataList({ children, className, label }: { children: React.ReactNode; className?: string; label?: string }) {
  return (
    <ul aria-label={label} className={cn("divide-y divide-ink/10 border-y border-ink/10", className)}>
      {children}
    </ul>
  );
}

type DataRowProps = {
  href?: string;
  /** Leading mono index or meta, e.g. "01" or a date. */
  lead?: React.ReactNode;
  title: React.ReactNode;
  meta?: React.ReactNode;
  trailing?: React.ReactNode;
  className?: string;
};

/** One row. With href the whole row is a link, focusable and keyboard friendly. */
export function DataRow({ href, lead, title, meta, trailing, className }: DataRowProps) {
  const inner = (
    <>
      {lead ? <span className="w-14 shrink-0 font-mono text-[0.6875rem] tracking-[0.08em] text-ink/50">{lead}</span> : null}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[0.9375rem] text-ink">{title}</span>
        {meta ? <span className="truncate font-mono text-[0.6875rem] tracking-[0.04em] text-ink/55">{meta}</span> : null}
      </span>
      {trailing ? <span className="flex shrink-0 items-center gap-2">{trailing}</span> : null}
      {href ? <ArrowRightIcon className="size-4 shrink-0 text-ink/40 transition-transform duration-500 group-hover:translate-x-1" /> : null}
    </>
  );
  const base = "flex items-center gap-4 px-1 py-4 sm:px-3";
  return (
    <li className={className}>
      {href ? (
        <Link href={href} className={cn("group outline-none transition-colors duration-300 hover:bg-white focus-visible:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt", base)}>
          {inner}
        </Link>
      ) : (
        <div className={base}>{inner}</div>
      )}
    </li>
  );
}
