"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import { NavIcon } from "@/components/app/shell/nav-icon";
import { setSidebarCollapsed, useSidebarCollapsed } from "@/components/app/shell/sidebar-state";
import type { ShellProps } from "@/components/app/shell/shell-types";
import { UserMenu } from "@/components/app/shell/user-menu";
import { SidebarIcon } from "@/components/app/app-icons";
import { OfinMark } from "@/components/brand/ofin-mark";
import { ArrowUpRightIcon } from "@/components/marketing/icons";
import { routes, siteConfig } from "@/config/site";
import type { NavItem } from "@/config/nav";
import { cn } from "@/lib/utils";

export function isActivePath(pathname: string, href: string) {
  if (href === routes.dashboard) return pathname === href;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Desktop sidebar: expands to labels or collapses to an icon rail. */
export function AppSidebar({ groups, user, summary, notifications, isAdmin }: ShellProps) {
  const collapsed = useSidebarCollapsed();
  const pathname = usePathname();

  return (
    <aside
      aria-label="Sidebar"
      className="fixed inset-y-0 left-0 z-40 hidden w-(--sidebar-w) flex-col border-r border-ink/10 bg-paper transition-[width] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] lg:flex"
    >
      {/* Brand row */}
      <div className="flex h-nav shrink-0 items-center justify-between border-b border-ink/10">
        {collapsed ? null : (
          <Link
            href={routes.dashboard}
            className="ml-4 inline-flex items-center gap-2 text-lg font-medium tracking-[-0.04em] text-ink outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt"
          >
            <OfinMark className="size-5" />
            {siteConfig.name}
            {isAdmin ? <span className="bg-ink px-1.5 py-0.5 font-mono text-[0.5625rem] tracking-[0.1em] text-paper">ADMIN</span> : null}
          </Link>
        )}
        <button
          type="button"
          onClick={() => setSidebarCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          aria-expanded={!collapsed}
          className={cn(
            "flex h-full items-center justify-center text-ink/60 outline-none transition-colors hover:bg-white hover:text-ink focus-visible:bg-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt",
            collapsed ? "w-full" : "w-nav",
          )}
        >
          <SidebarIcon className="size-[1.125rem]" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col overflow-y-auto" data-lenis-prevent>
        {groups.map((group, gi) => (
          <div key={group.label ?? gi} className={cn(gi > 0 && "mt-3", collapsed && gi > 0 && "mt-0 border-t border-ink/10")}>
            {group.label && !collapsed ? (
              <p className="px-4 pt-3 pb-1.5 font-mono text-[0.5625rem] tracking-[0.14em] text-ink/45 uppercase">{group.label}</p>
            ) : null}
            <ul className={cn(collapsed && "divide-y divide-ink/10")}>
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarLink item={item} active={isActivePath(pathname, item.href)} collapsed={collapsed} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Summary card + lime action */}
      <div className="shrink-0 border-t border-ink/10">
        {collapsed ? null : (
          <div className="flex flex-col gap-2 px-4 py-3.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm text-ink">{summary.title}</p>
              {summary.tag ? (
                <span
                  className={cn(
                    "px-1.5 py-0.5 font-mono text-[0.5625rem] tracking-[0.1em] uppercase",
                    summary.tag.tone === "lime" && "bg-lime",
                    summary.tag.tone === "sun" && "bg-sun",
                    summary.tag.tone === "blush" && "bg-blush",
                    summary.tag.tone === "paper" && "bg-paper-deep text-ink/70",
                  )}
                >
                  {summary.tag.label}
                </span>
              ) : null}
            </div>
            <p className="text-xs leading-relaxed text-ink/60">{summary.text}</p>
            {summary.meter ? <Meter {...summary.meter} /> : null}
          </div>
        )}
        <SummaryAction cta={summary.cta} collapsed={collapsed} />
        <UserMenu user={user} notifications={notifications} collapsed={collapsed} isAdmin={isAdmin} />
      </div>
    </aside>
  );
}

function SidebarLink({ item, active, collapsed }: { item: NavItem; active: boolean; collapsed: boolean }) {
  const content = (
    <>
      <span
        className={cn(
          "flex size-8 shrink-0 items-center justify-center transition-colors duration-300",
          active ? "bg-lime text-ink" : "text-ink/75 group-hover:text-ink",
        )}
      >
        <NavIcon name={item.icon} className="size-[1.125rem]" />
      </span>
      {collapsed ? null : <span className="min-w-0 flex-1 truncate">{item.label}</span>}
      {!collapsed && item.soon ? (
        <span className="font-mono text-[0.5625rem] tracking-[0.1em] text-ink/40">SOON</span>
      ) : null}
    </>
  );
  const base = cn(
    "group flex h-11 items-center gap-2.5 text-[0.9375rem] outline-none transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt",
    collapsed ? "justify-center px-0" : "px-2 pr-4",
  );

  if (item.soon) {
    return (
      <span aria-disabled="true" title={`${item.label} (coming soon)`} className={cn(base, "cursor-not-allowed text-ink/40")}>
        {content}
        {collapsed ? <span className="sr-only">{item.label} (coming soon)</span> : null}
      </span>
    );
  }
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(base, active ? "bg-paper-deep text-ink" : "text-ink/80 hover:bg-white hover:text-ink")}
    >
      {content}
      {collapsed ? <span className="sr-only">{item.label}</span> : null}
    </Link>
  );
}

function Meter({ used, total, label }: { used: number; total: number; label: string }) {
  const pct = total > 0 ? Math.min(100, Math.round((used / total) * 100)) : 0;
  return (
    <div className="flex flex-col gap-1.5 pt-1">
      <div className="h-1 w-full bg-ink/10" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={used} aria-label={label}>
        <div className="h-full bg-ink transition-[width] duration-700" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-right font-mono text-[0.625rem] text-ink/55">
        {used} of {total} {label}
      </p>
    </div>
  );
}

function SummaryAction({ cta, collapsed }: { cta: ShellProps["summary"]["cta"]; collapsed: boolean }) {
  const cls = cn(
    "flex h-12 w-full items-center justify-center gap-2 bg-lime text-[0.9375rem] text-ink outline-none transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt",
    !cta.soon && "hover:bg-ink hover:text-lime",
  );
  const inner = collapsed ? (
    <>
      <ArrowUpRightIcon className="size-4" />
      <span className="sr-only">{cta.label}</span>
    </>
  ) : (
    <>
      <ArrowUpRightIcon className="size-4" />
      {cta.label}
    </>
  );
  if (cta.soon) {
    return (
      <span aria-disabled="true" title={`${cta.label} (coming soon)`} className={cn(cls, "cursor-not-allowed opacity-70")}>
        {inner}
      </span>
    );
  }
  return (
    <Link href={cta.href} title={collapsed ? cta.label : undefined} className={cls}>
      {inner}
    </Link>
  );
}
