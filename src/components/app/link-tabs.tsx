import Link from "next/link";

import { cn } from "@/lib/utils";

type Tab = { key: string; label: string; href: string; count?: number };

/** Tabs that are links (state in the URL), styled as a segmented control. */
export function LinkTabs({ tabs, current, label }: { tabs: Tab[]; current: string; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-1 overflow-x-auto bg-paper-deep p-1 [scrollbar-width:none] sm:flex-wrap">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === current ? "page" : undefined}
          className={cn(
            "flex h-9 shrink-0 items-center gap-2 px-3 text-sm outline-none transition-colors focus-visible:outline-2 focus-visible:outline-cobalt",
            t.key === current ? "bg-white text-ink" : "text-ink/65 hover:text-ink",
          )}
        >
          {t.label}
          {t.count !== undefined ? <span className="font-mono text-[0.625rem] text-ink/50">{t.count}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
