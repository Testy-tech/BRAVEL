"use client";

import Link from "next/link";
import { useRef } from "react";

import { sectionIds, type Scene } from "@/components/marketing/content";
import { OfinMark } from "@/components/brand/ofin-mark";
import {
  ConsentScene,
  DraftScene,
  ResearchScene,
} from "@/components/marketing/illustrations/feature-scenes";
import { SourcesPortrait, VerifiedPortrait } from "@/components/marketing/illustrations/rail-art";
import { routes } from "@/config/site";
import { gsap, useGSAP } from "@/lib/marketing/gsap";

type Tool = { title: string; Scene: Scene; exchange: { from: "you" | "ofin"; text: string }[] };

const tools: Tool[] = [
  {
    title: "Research chat",
    Scene: ResearchScene,
    exchange: [
      { from: "you", text: "Find judgments on notice before recovery of premises." },
      { from: "ofin", text: "I found relevant passages in the library. Each one is quoted and linked to its source below." },
      { from: "you", text: "Only the Court of Appeal, please." },
      { from: "ofin", text: "Filtered. If nothing matches, I will say so rather than guess." },
    ],
  },
  {
    title: "Drafting templates",
    Scene: DraftScene,
    exchange: [
      { from: "you", text: "Start a tenancy agreement for Lagos State." },
      { from: "ofin", text: "Here is the template for your jurisdiction. Add the parties, premises and term to begin." },
    ],
  },
  {
    title: "Case summaries",
    Scene: SourcesPortrait,
    exchange: [
      { from: "you", text: "Summarise this judgment." },
      { from: "ofin", text: "Facts, issues, decision and reasoning, each tied to the court's own paragraph numbers." },
    ],
  },
  {
    title: "A verified profile",
    Scene: VerifiedPortrait,
    exchange: [
      { from: "you", text: "Add tenancy and land to my practice areas." },
      { from: "ofin", text: "Done. Clients in Lagos State will see your profile once verification is complete." },
    ],
  },
  {
    title: "Client requests",
    Scene: ConsentScene,
    exchange: [
      { from: "ofin", text: "New request: tenancy, Lagos State. A short summary, no names yet." },
      { from: "you", text: "Accept." },
      { from: "ofin", text: "The client has been asked to confirm before their details are shared with you." },
    ],
  },
];

/** "For lawyers": pinned horizontal scroll on desktop, swipeable row on touch screens. */
export function LawyerTools() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const track = ref.current?.querySelector<HTMLElement>("[data-tools-track]");
        const viewport = ref.current?.querySelector<HTMLElement>("[data-tools-viewport]");
        if (!track || !viewport) return;
        const distance = () => Math.max(0, track.scrollWidth - viewport.clientWidth);
        gsap.to(track, {
          x: () => -distance(),
          ease: "none",
          scrollTrigger: {
            trigger: "[data-tools-pin]",
            start: "top top+=52",
            end: () => `+=${distance()}`,
            pin: true,
            scrub: 0.8,
            invalidateOnRefresh: true,
          },
        });
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id={sectionIds.lawyers} aria-labelledby="lawyers-title" className="border-t border-ink/10">
      <div data-tools-pin className="flex flex-col bg-paper px-4 pt-4 pb-10 lg:h-[calc(100svh-var(--spacing-nav))] lg:px-8">
        <p className="eyebrow">[04] For lawyers</p>
        <div className="mt-6 flex items-end justify-between gap-6">
          <h2 id="lawyers-title" className="max-w-3xl text-[clamp(2rem,4vw,3.5rem)] leading-[1.02] tracking-[-0.04em] text-ink">
            Research that cites. Tools that fit your practice.
          </h2>
          <Link
            href={`${routes.signUp}?role=lawyer`}
            className="hidden h-11 shrink-0 items-center bg-ink px-6 text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:bg-cobalt sm:inline-flex"
          >
            Join as a lawyer
          </Link>
        </div>

        <div
          data-tools-viewport
          className="mt-10 -mx-4 flex-1 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:overflow-hidden lg:px-0"
        >
          <ul data-tools-track className="flex h-full w-max gap-4 lg:gap-6">
            {tools.map((tool, index) => (
              <li key={tool.title} className="flex h-full w-[85vw] max-w-[44rem] flex-col sm:w-[38rem] lg:w-[44rem]">
                <div className="grid min-h-[22rem] flex-1 grid-cols-[1fr_1.1fr] gap-3 lg:min-h-0">
                  <div className="overflow-hidden">
                    <tool.Scene className="size-full" />
                  </div>
                  <div className="flex flex-col gap-2 overflow-hidden">
                    {tool.exchange.map((m, i) =>
                      m.from === "you" ? (
                        <p key={i} className="bg-paper-deep px-3 py-2 text-sm text-ink/80">
                          {m.text}
                        </p>
                      ) : (
                        <p key={i} className="flex gap-2 px-1 py-1 text-sm text-ink">
                          <OfinMark className="mt-0.5 size-4 shrink-0" />
                          <span>{m.text}</span>
                        </p>
                      ),
                    )}
                  </div>
                </div>
                <h3 className="mt-4 flex items-baseline gap-3 text-xl tracking-[-0.03em] text-ink">
                  <span className="font-mono text-[0.6875rem] tracking-normal text-ink/45">{String(index + 1).padStart(2, "0")}</span>
                  {tool.title}
                </h3>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
