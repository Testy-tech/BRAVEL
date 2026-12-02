"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { isActivePath } from "@/components/app/shell/app-sidebar";
import { NotificationBell } from "@/components/app/shell/notification-bell";
import type { ShellProps } from "@/components/app/shell/shell-types";
import { SignOutIcon } from "@/components/app/app-icons";
import { OfinMark } from "@/components/brand/ofin-mark";
import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import { ArrowUpRightIcon, CloseIcon, MenuIcon, PlusIcon } from "@/components/marketing/icons";
import { useLenis } from "@/components/motion/smooth-scroll";
import { routes, siteConfig } from "@/config/site";
import type { NavGroup } from "@/config/nav";
import { gsap, motionOK, useGSAP } from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";
import { signOut } from "@/server/actions/auth";

function currentLabel(groups: NavGroup[], pathname: string): string {
  for (const group of groups) {
    for (const item of group.items) if (isActivePath(pathname, item.href)) return item.label;
  }
  const seg = pathname.split("/").filter(Boolean).at(-1) ?? "home";
  return seg.replace(/[-_]/g, " ");
}

/** Fixed bar above the content: breadcrumb, jurisdiction, cobalt primary action. */
export function AppTopBar(props: ShellProps) {
  const { groups, primaryAction, jurisdictionLabel } = props;
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const label = currentLabel(groups, pathname);

  return (
    <>
      <header className="fixed top-0 right-0 left-0 z-30 flex h-nav items-stretch border-b border-ink/10 bg-paper/92 backdrop-blur-md transition-[left] duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] lg:left-(--sidebar-w)">
        {/* Mobile brand */}
        <Link
          href={routes.dashboard}
          className="ml-4 inline-flex items-center gap-2 self-center text-lg font-medium tracking-[-0.04em] text-ink outline-none focus-visible:outline-2 focus-visible:outline-cobalt lg:hidden"
        >
          <OfinMark className="size-5" />
          {siteConfig.name}
        </Link>

        {/* Desktop breadcrumb */}
        <nav aria-label="Breadcrumb" className="hidden items-center gap-2 px-6 font-mono text-[0.6875rem] tracking-[0.1em] text-ink/50 uppercase lg:flex">
          <span>{siteConfig.name}</span>
          <span aria-hidden="true">/</span>
          <span className="text-ink" aria-current="page">
            {label}
          </span>
        </nav>

        <div className="ml-auto flex items-center gap-3 pr-3 lg:pr-4">
          <JurisdictionBadge label={jurisdictionLabel} className="hidden sm:inline-flex" />
        </div>

        <PrimaryAction action={primaryAction} className="hidden sm:flex" />
        <PrimaryAction action={primaryAction} compact className="my-2 mr-2 flex sm:hidden" />

        <button
          type="button"
          className="flex w-nav items-center justify-center border-l border-ink/10 text-ink outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="app-mobile-menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
          <span className="sr-only">{menuOpen ? "Close menu" : "Open menu"}</span>
        </button>
      </header>
      {menuOpen ? <MobileMenu {...props} onClose={() => setMenuOpen(false)} /> : null}
    </>
  );
}

function PrimaryAction({ action, className, compact = false }: { action: ShellProps["primaryAction"]; className?: string; compact?: boolean }) {
  const cls = cn(
    "items-center gap-2 text-paper outline-none transition-colors duration-300 focus-visible:outline-2 focus-visible:-outline-offset-2",
    compact
      ? "bg-ink px-3 text-[0.8125rem] focus-visible:outline-cobalt"
      : "bg-cobalt px-5 text-[0.9375rem] focus-visible:outline-lime",
    !action.soon && (compact ? "hover:bg-ink/85" : "hover:bg-cobalt-deep"),
    className,
  );
  if (action.soon) {
    return (
      <span aria-disabled="true" title={`${action.label} (coming soon)`} className={cn(cls, "cursor-not-allowed opacity-80")}>
        {compact ? null : <PlusIcon className="size-4" />}
        {action.label}
      </span>
    );
  }
  return (
    <Link href={action.href} className={cls}>
      {compact ? null : <PlusIcon className="size-4" />}
      {action.label}
    </Link>
  );
}

/** Full-screen menu for small screens. Traps focus, closes on Escape and on navigation. */
function MobileMenu({ groups, user, summary, primaryAction, jurisdictionLabel, notifications, onClose }: ShellProps & { onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const lenis = useLenis();
  const [openedAt] = useState(pathname);

  // Close when the route changes.
  useEffect(() => {
    if (pathname !== openedAt) onClose();
  }, [pathname, openedAt, onClose]);

  useEffect(() => {
    lenis?.stop();
    const previous = document.activeElement as HTMLElement | null;
    const root = ref.current;
    root?.querySelector<HTMLElement>("a,button")?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key !== "Tab" || !root) return;
      const focusables = Array.from(root.querySelectorAll<HTMLElement>("a[href],button:not([disabled])"));
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      lenis?.start();
      previous?.focus();
    };
  }, [lenis, onClose]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        gsap.from("[data-menu-item]", { y: 28, opacity: 0, duration: 0.8, stagger: 0.04, ease: "expo.out" });
      });
    },
    { scope: ref },
  );

  return (
    <div
      ref={ref}
      id="app-mobile-menu"
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      className="fixed inset-0 z-40 flex flex-col overflow-y-auto bg-paper lg:hidden"
      data-lenis-prevent
    >
      {/* Top row: who is signed in, close. */}
      <div className="sticky top-0 z-10 flex h-nav shrink-0 items-stretch border-b border-ink/10 bg-paper">
        <div className="flex min-w-0 flex-1 items-center gap-3 pl-4">
          <span className="flex size-8 shrink-0 items-center justify-center bg-ink font-mono text-[0.625rem] text-paper">{user.initials}</span>
          <span className="truncate text-sm text-ink">{user.name}</span>
        </div>
        <NotificationBell feed={notifications} side="bottom" className="w-nav border-l border-ink/10" />
        <button
          type="button"
          onClick={onClose}
          className="flex w-nav items-center justify-center border-l border-ink/10 text-ink outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-cobalt"
        >
          <CloseIcon className="size-5" />
          <span className="sr-only">Close menu</span>
        </button>
      </div>

      {/* Big stacked links, anchored to the bottom of the screen. */}
      <nav aria-label="Main" className="flex flex-1 flex-col justify-end px-4 pt-10 pb-8">
        {groups.map((group, gi) => (
          <div key={group.label ?? gi} className={cn(gi > 0 && "mt-7")}>
            {group.label ? (
              <p data-menu-item className="mb-2 inline-flex border border-ink/20 px-1.5 py-0.5 font-mono text-[0.625rem] tracking-[0.12em] text-ink/60 uppercase">
                {group.label}
              </p>
            ) : null}
            <ul>
              {group.items.map((item) => {
                const active = isActivePath(pathname, item.href);
                return (
                  <li key={item.href} data-menu-item>
                    {item.soon ? (
                      <span aria-disabled="true" className="flex items-baseline gap-2 py-0.5 text-[2.125rem] leading-[1.12] tracking-[-0.04em] text-ink/25">
                        {item.label}
                        <span className="font-mono text-[0.5625rem] tracking-[0.1em] text-ink/40">SOON</span>
                      </span>
                    ) : (
                      <Link
                        href={item.href}
                        aria-current={active ? "page" : undefined}
                        className="group flex items-center gap-3 py-0.5 text-[2.125rem] leading-[1.12] tracking-[-0.04em] text-ink outline-none focus-visible:bg-white"
                      >
                        <span className={cn(active && "bg-lime px-1 -mx-1")}>{item.label}</span>
                        {active ? <span className="font-mono text-[0.5625rem] tracking-[0.1em] text-ink/50">YOU ARE HERE</span> : null}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-ink/10" data-menu-item>
        <div className="flex flex-col gap-3 px-4 py-4">
          <JurisdictionBadge label={jurisdictionLabel} className="self-start" />
          <div className="flex flex-col gap-1">
            <p className="text-sm text-ink">{summary.title}</p>
            <p className="text-xs text-ink/60">{summary.text}</p>
          </div>
        </div>
        <div className="grid grid-cols-2">
          <PrimaryAction action={primaryAction} className="flex h-14 justify-center" />
          {summary.cta.soon ? (
            <span aria-disabled="true" className="flex h-14 items-center justify-center gap-2 bg-lime text-ink opacity-70">
              {summary.cta.label}
            </span>
          ) : (
            <Link href={summary.cta.href} className="flex h-14 items-center justify-center gap-2 bg-lime text-ink outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ink">
              <ArrowUpRightIcon className="size-4" />
              {summary.cta.label}
            </Link>
          )}
        </div>
        <div className="flex items-center justify-between gap-3 px-4 py-4">
          <span className="truncate font-mono text-[0.625rem] tracking-[0.1em] text-ink/50 uppercase">{user.email}</span>
          <button
            type="button"
            onClick={() => void signOut()}
            className="flex shrink-0 items-center gap-2 text-sm text-ink/70 outline-none hover:text-ink focus-visible:outline-2 focus-visible:outline-cobalt"
          >
            <SignOutIcon className="size-4" />
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
