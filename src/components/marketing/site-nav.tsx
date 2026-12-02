"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState } from "react";

import { OfinMark } from "@/components/brand/ofin-mark";
import { navItems, type NavItem } from "@/components/marketing/content";
import { ArrowRightIcon, CloseIcon, MenuIcon } from "@/components/marketing/icons";
import { scrollToId, useLenis } from "@/components/marketing/smooth-scroll";
import { routes, siteConfig } from "@/config/site";
import { gsap, motionOK, useGSAP } from "@/lib/marketing/gsap";
import { cn } from "@/lib/utils";

/** Anchor links work from any marketing page; on the landing page they scroll smoothly. */
function useSectionLink() {
  const lenis = useLenis();
  const pathname = usePathname();
  return useCallback(
    (event: React.MouseEvent, id: string) => {
      if (pathname !== "/") return;
      if (scrollToId(lenis, id)) event.preventDefault();
    },
    [lenis, pathname],
  );
}

export function SiteNav() {
  const navRef = useRef<HTMLElement>(null);
  const [scrolled, setScrolled] = useState(false);
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const closeTimer = useRef<number | undefined>(undefined);
  const lenis = useLenis();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Pause smooth scrolling while the mobile menu covers the page.
  useEffect(() => {
    if (!lenis) return;
    if (mobileOpen) lenis.stop();
    else lenis.start();
  }, [lenis, mobileOpen]);

  const open = useCallback((label: string) => {
    window.clearTimeout(closeTimer.current);
    setOpenMenu(label);
  }, []);
  const scheduleClose = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), 140);
  }, []);
  const closeNow = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setOpenMenu(null);
  }, []);

  useEffect(() => {
    if (!openMenu && !mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setMobileOpen(false);
      setOpenMenu((current) => {
        if (current) navRef.current?.querySelector<HTMLButtonElement>(`[data-menu-trigger="${current}"]`)?.focus();
        return null;
      });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openMenu, mobileOpen]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        gsap.from("[data-nav-reveal]", {
          yPercent: -120,
          opacity: 0,
          duration: 0.9,
          ease: "expo.out",
          stagger: 0.05,
          delay: 0.1,
        });
      });
    },
    { scope: navRef },
  );

  const activeItem = navItems.find((item) => item.label === openMenu && item.menu);

  return (
    <header
      ref={navRef}
      onMouseLeave={scheduleClose}
      className="fixed inset-x-0 top-0 z-50 lg:right-rail"
    >
      <div
        className={cn(
          "relative z-10 flex h-nav items-center border-b border-ink/10 bg-paper/95 px-4 backdrop-blur-md transition-shadow duration-500 lg:px-8",
          scrolled && "shadow-[0_1px_0_0_rgb(21_21_21/0.04)]",
        )}
      >
        <div data-nav-reveal className="flex flex-1 items-center">
          <Link
            href="/"
            className="inline-flex items-center gap-2 rounded-md text-xl font-medium tracking-[-0.04em] text-ink outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40"
            onClick={(e) => {
              if (window.location.pathname === "/") {
                e.preventDefault();
                if (lenis) lenis.scrollTo(0, { duration: 1.4 });
                else window.scrollTo({ top: 0 });
              }
            }}
          >
            <OfinMark className="size-6" />
            <span>{siteConfig.name}</span>
          </Link>
        </div>

        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-7 text-[0.9375rem]">
            {navItems.map((item) => (
              <li key={item.label} data-nav-reveal>
                <NavEntry
                  item={item}
                  isOpen={openMenu === item.label}
                  onOpen={open}
                  onClose={closeNow}
                  onScheduleClose={scheduleClose}
                />
              </li>
            ))}
          </ul>
        </nav>

        <div data-nav-reveal className="flex flex-1 items-center justify-end gap-3">
          <Link
            href={routes.signIn}
            className="link-underline hidden rounded-sm py-1 text-[0.9375rem] text-ink outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40 sm:inline"
          >
            Sign in
          </Link>
          <Link
            href={`${routes.signUp}?role=client`}
            className="inline-flex h-9 items-center bg-ink px-4 text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:ring-3 focus-visible:ring-cobalt/40 lg:hidden"
          >
            Find a lawyer
          </Link>
          <button
            type="button"
            className="inline-flex size-9 items-center justify-center rounded-md text-ink outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40 lg:hidden"
            aria-expanded={mobileOpen}
            aria-controls="mobile-menu"
            onClick={() => setMobileOpen((v) => !v)}
          >
            {mobileOpen ? <CloseIcon className="size-5" /> : <MenuIcon className="size-5" />}
            <span className="sr-only">{mobileOpen ? "Close menu" : "Open menu"}</span>
          </button>
        </div>
      </div>

      <MegaMenu item={activeItem} onEnter={open} onLeave={scheduleClose} onNavigate={closeNow} />
      <MobileMenu open={mobileOpen} onNavigate={() => setMobileOpen(false)} />
    </header>
  );
}

type NavEntryProps = {
  item: NavItem;
  isOpen: boolean;
  onOpen: (label: string) => void;
  onClose: () => void;
  onScheduleClose: () => void;
};

function NavEntry({ item, isOpen, onOpen, onClose, onScheduleClose }: NavEntryProps) {
  const onSectionLink = useSectionLink();
  const base =
    "link-underline rounded-sm py-1 text-ink/85 outline-none transition-colors hover:text-ink focus-visible:ring-3 focus-visible:ring-cobalt/40";

  if (!item.menu) {
    return (
      <a href={`/#${item.id}`} className={base} onMouseEnter={onClose} onClick={(e) => onSectionLink(e, item.id)}>
        {item.label}
      </a>
    );
  }

  return (
    <button
      type="button"
      data-menu-trigger={item.label}
      className={cn(base, isOpen && "bg-[length:100%_1px] text-ink")}
      aria-expanded={isOpen}
      aria-controls="mega-menu"
      onMouseEnter={() => onOpen(item.label)}
      onFocus={() => onOpen(item.label)}
      onMouseLeave={onScheduleClose}
      onClick={() => (isOpen ? onClose() : onOpen(item.label))}
    >
      {item.label}
    </button>
  );
}

type MegaMenuProps = {
  item: NavItem | undefined;
  onEnter: (label: string) => void;
  onLeave: () => void;
  onNavigate: () => void;
};

function MegaMenu({ item, onEnter, onLeave, onNavigate }: MegaMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const [rendered, setRendered] = useState<NavItem | undefined>(item);
  const [active, setActive] = useState(0);
  const onSectionLink = useSectionLink();
  const listId = useId();

  // Keep the last menu mounted while it animates out.
  useEffect(() => {
    if (!item) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- sync the rendered menu with the hovered trigger
    setRendered(item);
    setActive(0);
  }, [item]);

  useGSAP(
    () => {
      const panel = panelRef.current;
      if (!panel) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (item) {
        gsap.killTweensOf(panel);
        gsap.set(panel, { visibility: "visible" });
        gsap.fromTo(
          panel,
          { clipPath: "inset(0% 0% 100% 0%)" },
          { clipPath: "inset(0% 0% 0% 0%)", duration: reduce ? 0 : 0.7, ease: "expo.out" },
        );
        if (!reduce) {
          gsap.fromTo(
            panel.querySelectorAll("[data-menu-link]"),
            { yPercent: 60, opacity: 0 },
            { yPercent: 0, opacity: 1, duration: 0.6, ease: "expo.out", stagger: 0.04, delay: 0.08 },
          );
        }
      } else {
        gsap.to(panel, {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: reduce ? 0 : 0.45,
          ease: "expo.inOut",
          onComplete: () => {
            gsap.set(panel, { visibility: "hidden" });
          },
        });
      }
    },
    { dependencies: [item?.label], scope: panelRef },
  );

  // Cross-fade the illustration when the hovered link changes.
  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const scenes = panelRef.current?.querySelectorAll<HTMLElement>("[data-menu-scene]");
      scenes?.forEach((scene, i) => {
        gsap.to(scene, {
          opacity: i === active ? 1 : 0,
          scale: i === active ? 1 : 1.06,
          duration: reduce ? 0 : 0.6,
          ease: "power3.out",
        });
      });
    },
    { dependencies: [active, rendered?.label], scope: panelRef },
  );

  const menu = rendered?.menu;

  return (
    <div
      ref={panelRef}
      id="mega-menu"
      onMouseEnter={() => rendered && onEnter(rendered.label)}
      onMouseLeave={onLeave}
      className="invisible absolute inset-x-0 top-full hidden h-[min(42rem,calc(100svh-var(--spacing-nav)))] border-b border-ink/10 bg-paper-deep lg:block"
      style={{ clipPath: "inset(0% 0% 100% 0%)" }}
    >
      {menu && rendered ? (
        <div className="grid h-full grid-cols-[1fr_1.15fr] gap-8 p-8">
          <div className="flex flex-col justify-between">
            <ul id={listId} className="flex flex-col">
              {menu.items.map((link, i) => (
                <li key={link.label} className="overflow-hidden">
                  <a
                    data-menu-link
                    href={`/#${rendered.id}`}
                    onMouseEnter={() => setActive(i)}
                    onFocus={() => setActive(i)}
                    onClick={(e) => {
                      onSectionLink(e, rendered.id);
                      onNavigate();
                    }}
                    className={cn(
                      "block rounded-sm py-0.5 text-[clamp(1.5rem,2.2vw,2.25rem)] leading-tight tracking-[-0.03em] outline-none transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-cobalt/40",
                      i === active ? "text-ink" : "text-ink/35 hover:text-ink",
                    )}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
            <a
              data-menu-link
              href={`/#${rendered.id}`}
              onClick={(e) => {
                onSectionLink(e, rendered.id);
                onNavigate();
              }}
              className="group inline-flex w-fit items-center gap-3 rounded-sm text-2xl tracking-[-0.03em] text-ink outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40"
            >
              {menu.allLabel}
              <ArrowRightIcon className="size-6 transition-transform duration-500 group-hover:translate-x-1.5" />
            </a>
          </div>
          <div className="relative overflow-hidden bg-ink">
            {menu.items.map(({ label, Scene }, i) => (
              <div key={label} data-menu-scene className="absolute inset-0" style={{ opacity: i === 0 ? 1 : 0 }}>
                <Scene className="size-full" />
              </div>
            ))}
            <span className="absolute top-3 right-3 bg-ink px-3 py-1.5 text-xs text-paper">{rendered.label}</span>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function MobileMenu({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const onSectionLink = useSectionLink();

  useGSAP(
    () => {
      const el = ref.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (open) {
        gsap.set(el, { display: "flex" });
        gsap.fromTo(el, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: reduce ? 0 : 0.6, ease: "expo.out" });
        if (!reduce) {
          gsap.fromTo(
            el.querySelectorAll("[data-m-link]"),
            { yPercent: 100, opacity: 0 },
            { yPercent: 0, opacity: 1, stagger: 0.05, duration: 0.6, ease: "expo.out", delay: 0.1 },
          );
        }
      } else {
        gsap.to(el, {
          clipPath: "inset(0% 0% 100% 0%)",
          duration: reduce ? 0 : 0.4,
          ease: "expo.in",
          onComplete: () => {
            gsap.set(el, { display: "none" });
          },
        });
      }
    },
    { dependencies: [open], scope: ref },
  );

  return (
    <div
      ref={ref}
      id="mobile-menu"
      data-lenis-prevent
      className="fixed inset-x-0 top-nav bottom-0 hidden flex-col justify-between overflow-y-auto bg-paper px-4 pt-6 pb-8 lg:hidden"
      style={{ clipPath: "inset(0% 0% 100% 0%)" }}
    >
      <nav aria-label="Mobile">
        <ul className="flex flex-col">
          {navItems.map((item) => (
            <li key={item.label} className="overflow-hidden border-b border-ink/10">
              <a
                data-m-link
                href={`/#${item.id}`}
                onClick={(e) => {
                  onSectionLink(e, item.id);
                  onNavigate();
                }}
                className="flex items-center justify-between py-4 text-3xl tracking-[-0.03em] text-ink outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40"
              >
                {item.label}
                <ArrowRightIcon className="size-6" />
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-10 flex flex-col gap-3">
        <Link
          data-m-link
          href={`${routes.signUp}?role=client`}
          className="flex h-14 items-center justify-center bg-cobalt text-lg text-paper outline-none focus-visible:ring-3 focus-visible:ring-ink/40"
        >
          I need legal help
        </Link>
        <Link
          data-m-link
          href={`${routes.signUp}?role=lawyer`}
          className="flex h-14 items-center justify-center border border-ink text-lg text-ink outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40"
        >
          I&apos;m a lawyer
        </Link>
        <Link data-m-link href={routes.signIn} className="py-2 text-center text-ink/70 underline underline-offset-4">
          Sign in
        </Link>
      </div>
    </div>
  );
}
