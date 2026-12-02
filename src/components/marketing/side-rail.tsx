"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

import { sectionIds } from "@/components/marketing/content";
import { ArrowUpIcon, ChevronIcon } from "@/components/marketing/icons";
import {
  AdireTile,
  CollageTile,
  GavelTile,
  GeoTile,
  NibTile,
  SwirlTile,
  railTiles,
} from "@/components/marketing/illustrations/rail-art";
import { scrollToId, useLenis } from "@/components/marketing/smooth-scroll";
import { routes } from "@/config/site";
import { gsap, useGSAP } from "@/lib/marketing/gsap";
import { cn } from "@/lib/utils";

const exploreLinks = [
  { label: "Ask a question", id: sectionIds.ask, Tile: GeoTile },
  { label: "What you can do", id: sectionIds.features, Tile: SwirlTile },
  { label: "How it works", id: sectionIds.how, Tile: CollageTile },
  { label: "For lawyers", id: sectionIds.lawyers, Tile: GavelTile },
  { label: "Pricing", id: sectionIds.pricing, Tile: NibTile },
  { label: "Coverage", id: sectionIds.coverage, Tile: AdireTile },
];

/** Fixed rail on the right (desktop only): CTA block, explore panel and a slow art marquee. */
export function SideRail() {
  const railRef = useRef<HTMLElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [atFooter, setAtFooter] = useState(false);
  const lenis = useLenis();
  const pathname = usePathname();

  // Swap the art for the big vertical CTA once the footer is on screen.
  useEffect(() => {
    const footer = document.getElementById("site-footer");
    if (!footer) return;
    const observer = new IntersectionObserver(([entry]) => setAtFooter(entry.isIntersecting), {
      rootMargin: "0px 0px -35% 0px",
    });
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setExpanded(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [expanded]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        const track = railRef.current?.querySelector<HTMLElement>("[data-rail-track]");
        if (!track) return;
        const loop = gsap.to(track, { yPercent: -50, ease: "none", duration: 60, repeat: -1 });
        const area = track.parentElement;
        const slow = () => gsap.to(loop, { timeScale: 0.15, duration: 0.6 });
        const resume = () => gsap.to(loop, { timeScale: 1, duration: 0.6 });
        area?.addEventListener("mouseenter", slow);
        area?.addEventListener("mouseleave", resume);
        gsap.from(railRef.current, { xPercent: 100, duration: 1.1, ease: "expo.out", delay: 0.2 });
        return () => {
          area?.removeEventListener("mouseenter", slow);
          area?.removeEventListener("mouseleave", resume);
        };
      });
    },
    { scope: railRef },
  );

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.to("[data-rail-art]", { autoAlpha: atFooter ? 0 : 1, duration: reduce ? 0 : 0.5, ease: "power2.out" });
      gsap.to("[data-rail-cta]", {
        autoAlpha: atFooter ? 1 : 0,
        yPercent: atFooter ? 0 : 12,
        duration: reduce ? 0 : 0.7,
        ease: "expo.out",
      });
    },
    { dependencies: [atFooter], scope: railRef },
  );

  useGSAP(
    () => {
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const panel = railRef.current?.querySelector("[data-explore-panel]");
      if (!panel) return;
      gsap.to(panel, {
        x: 0,
        xPercent: expanded ? 0 : 100,
        autoAlpha: expanded ? 1 : 0,
        duration: reduce ? 0 : 0.7,
        ease: "expo.out",
      });
      if (expanded && !reduce) {
        gsap.fromTo(
          panel.querySelectorAll("[data-explore-link]"),
          { x: 24, opacity: 0 },
          { x: 0, opacity: 1, stagger: 0.04, duration: 0.5, ease: "expo.out", delay: 0.1 },
        );
      }
    },
    { dependencies: [expanded], scope: railRef },
  );

  return (
    <aside
      ref={railRef}
      aria-label="Explore"
      className="fixed top-0 right-0 bottom-0 z-40 hidden w-rail flex-col bg-paper lg:flex"
    >
      <Link
        href={`${routes.signUp}?role=client`}
        className="flex h-nav shrink-0 items-center justify-center bg-ink text-[0.9375rem] text-paper outline-none transition-colors duration-300 hover:bg-cobalt focus-visible:bg-cobalt"
      >
        Find a lawyer
      </Link>

      <div className="relative flex min-h-0 flex-1">
        <div className="flex w-7 shrink-0 flex-col items-center gap-3 border-x border-ink/10 bg-paper-deep pt-4">
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls="explore-panel"
            className="flex flex-col items-center gap-3 rounded-sm text-ink/80 outline-none hover:text-ink focus-visible:ring-3 focus-visible:ring-cobalt/40"
          >
            <ChevronIcon className={cn("size-4 transition-transform duration-500", expanded && "rotate-180")} />
            <span className="font-mono text-[0.625rem] tracking-[0.12em] whitespace-nowrap [writing-mode:vertical-rl] rotate-180">Explore the platform</span>
          </button>
        </div>

        <div className="relative min-w-0 flex-1 overflow-hidden">
          <div data-rail-art className="absolute inset-0">
            <div data-rail-track className="flex flex-col gap-1.5 pt-1.5 pr-1.5 pl-1.5">
              {[0, 1].map((copy) =>
                railTiles.map((Tile, i) => (
                  <Tile key={`${copy}-${i}`} className="block h-auto w-full" />
                )),
              )}
            </div>
          </div>

          <Link
            data-rail-cta
            href={`${routes.signUp}?role=client`}
            className="invisible absolute inset-0 flex flex-col items-center justify-end gap-6 pb-10 text-ink opacity-0 outline-none transition-colors hover:text-cobalt focus-visible:text-cobalt"
            tabIndex={atFooter ? 0 : -1}
            aria-hidden={!atFooter}
          >
            <ArrowUpIcon className="size-14" strokeWidth={1.5} />
            <span className="text-[4.25rem] leading-none tracking-[-0.04em] whitespace-nowrap [writing-mode:vertical-rl] rotate-180">
              Find a lawyer
            </span>
          </Link>
        </div>

        <div
          id="explore-panel"
          data-explore-panel
          data-lenis-prevent
          style={{ transform: "translateX(100%)" }}
          className="invisible absolute top-0 right-0 bottom-0 w-[22rem] overflow-y-auto border-l border-ink/10 bg-paper p-5 opacity-0 shadow-[-24px_0_48px_-24px_rgb(21_21_21/0.25)]"
        >
          <div className="mb-5 flex items-center justify-between">
            <p className="eyebrow">Explore the platform</p>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              className="rounded-sm px-2 py-1 text-sm text-ink/70 outline-none hover:text-ink focus-visible:ring-3 focus-visible:ring-cobalt/40"
            >
              Close
            </button>
          </div>
          <ul className="flex flex-col gap-2">
            {exploreLinks.map(({ label, id, Tile }) => (
              <li key={id}>
                <a
                  data-explore-link
                  href={`/#${id}`}
                  onClick={(e) => {
                    if (pathname === "/" && scrollToId(lenis, id)) e.preventDefault();
                    setExpanded(false);
                  }}
                  className="group flex items-center gap-4 rounded-sm p-1.5 outline-none hover:bg-paper-deep focus-visible:ring-3 focus-visible:ring-cobalt/40"
                >
                  <span className="block h-16 w-14 shrink-0 overflow-hidden">
                    <Tile className="size-full transition-transform duration-700 group-hover:scale-110" />
                  </span>
                  <span className="text-xl tracking-[-0.03em] text-ink">{label}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
