"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { sectionIds } from "@/components/marketing/content";
import { ArrowUpIcon, StatuteIcon, GavelIcon } from "@/components/marketing/icons";
import { routes } from "@/config/site";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";

const steps = [
  {
    title: "Ask in your own words",
    body: "Type your question the way you would say it. Pick your jurisdiction once; everything follows it.",
  },
  {
    title: "Check every source",
    body: "Answers are drawn only from statutes and judgments in our library, and each one links back to the text it came from.",
  },
  {
    title: "Meet a verified lawyer",
    body: "Need more than information? See lawyers who practise in your area of law, where you live, and pick who to contact.",
  },
  {
    title: "Stay in control",
    body: "Nothing about you reaches a lawyer until you agree. Withdraw consent at any time.",
  },
];

/** "How it works": sticky product mock on the left, numbered steps on the right. */
export function HowItWorks() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const items = gsap.utils.toArray<HTMLElement>("[data-step]");
      const triggers = items.map((el, i) =>
        ScrollTrigger.create({
          trigger: el,
          start: "top 60%",
          end: "bottom 60%",
          onToggle: (self) => self.isActive && setActive(i),
        }),
      );
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.from("[data-how-title]", {
          yPercent: 100,
          opacity: 0,
          duration: 1,
          ease: "expo.out",
          scrollTrigger: { trigger: "[data-how-title]", start: "top 85%" },
        });
      });
      return () => triggers.forEach((t) => t.kill());
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id={sectionIds.how} aria-labelledby="how-title" className="border-t border-ink/10">
      <div className="px-4 pt-4 lg:px-8">
        <p className="eyebrow">[03] How it works</p>
        <div className="mt-6 flex items-end justify-between gap-6 border-b border-ink/10 pb-6">
          <h2 id="how-title" className="overflow-hidden text-[clamp(2rem,4vw,3.5rem)] leading-none tracking-[-0.04em] text-ink">
            <span data-how-title className="block">
              Ask it. Check it. Connect.
            </span>
          </h2>
          <Link
            href={routes.signUp}
            className="hidden h-11 shrink-0 items-center bg-ink px-6 text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:bg-cobalt sm:inline-flex"
          >
            Try it free
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <div className="hidden border-r border-ink/10 bg-paper-deep lg:block">
          <div className="sticky top-nav flex h-[calc(100svh-var(--spacing-nav))] items-center justify-center p-10">
            <ProductMock step={active} />
          </div>
        </div>
        <ol className="flex min-w-0 flex-col">
          {steps.map((s, i) => (
            <li
              key={s.title}
              data-step
              className={cn(
                "flex min-h-[60svh] flex-col justify-center border-b border-ink/10 px-4 py-14 transition-opacity duration-500 last:border-b-0 lg:min-h-[80svh] lg:px-12",
                i === active ? "opacity-100" : "lg:opacity-80",
              )}
            >
              <span className="font-mono text-sm text-ink/65">[ 0{i + 1} ]</span>
              <h3 className="mt-2 text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.05] tracking-[-0.04em] text-ink">{s.title}</h3>
              <p className="mt-3 max-w-sm text-ink/70">{s.body}</p>
              <div className="mt-8 lg:hidden">
                <ProductMock step={i} />
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/** Illustrated product window. Each step lights up a different part of it. */
function ProductMock({ step }: { step: number }) {
  const on = (i: number) => (step === i ? "opacity-100" : "opacity-100 lg:opacity-70");
  return (
    <div aria-hidden="true" className="w-full max-w-[40rem] overflow-hidden border border-ink/15 bg-paper shadow-[0_30px_60px_-30px_rgb(21_21_21/0.35)]">
      <div className="flex items-center gap-2 border-b border-ink/10 px-3 py-2">
        <span className="size-2.5 rounded-full bg-coral" />
        <span className="size-2.5 rounded-full bg-sun" />
        <span className="size-2.5 rounded-full bg-lime" />
        <span className="ml-auto bg-paper-deep px-2 py-0.5 font-mono text-[0.625rem] text-ink/65">Nigeria · Lagos State</span>
      </div>
      <div className="grid grid-cols-[1.4fr_1fr]">
        {/* conversation */}
        <div className="flex flex-col gap-3 border-r border-ink/10 p-4">
          <div className={cn("ml-auto max-w-[85%] bg-paper-deep px-3 py-2 text-xs text-ink transition-opacity duration-500", on(0))}>
            My landlord wants me out next week. Is that allowed?
          </div>
          <div className={cn("max-w-[92%] bg-lime/70 px-3 py-2 text-xs leading-relaxed text-ink transition-opacity duration-500", step >= 1 ? "opacity-100" : "opacity-100 lg:opacity-70")}>
            Here is what the law in your jurisdiction generally says about notice before recovery of premises
            <sup className="ml-0.5 text-cobalt">[1]</sup> and how courts have read it<sup className="ml-0.5 text-cobalt">[2]</sup>.
            <span className="mt-2 block font-mono text-[0.5625rem] text-ink/65">General information, not legal advice.</span>
          </div>
          <div className={cn("flex items-center justify-between gap-2 border border-ink/15 px-3 py-2 transition-opacity duration-500", on(2))}>
            <span className="flex items-center gap-2 text-xs text-ink">
              <span className="size-6 rounded-full bg-court" />
              Verified · Tenancy · Lagos
            </span>
            <span className="bg-cobalt px-2 py-1 text-[0.625rem] text-paper">Contact</span>
          </div>
          <div className="mt-auto flex items-center gap-2 bg-paper-deep p-2">
            <span className="h-2 flex-1 bg-ink/10" />
            <span className="flex size-7 items-center justify-center bg-cobalt text-paper">
              <ArrowUpIcon className="size-4" />
            </span>
          </div>
        </div>
        {/* sources + consent */}
        <div className="flex flex-col gap-2 p-4">
          <p className="font-mono text-[0.5625rem] tracking-[0.12em] text-ink/65 uppercase">Sources</p>
          {[
            { Icon: StatuteIcon, label: "Statute · Lagos State", tone: "bg-sun" },
            { Icon: GavelIcon, label: "Judgment · Court of Appeal", tone: "bg-blush" },
          ].map(({ Icon, label, tone }, i) => (
            <div key={label} className={cn("flex items-start gap-2 border border-ink/10 p-2 transition-opacity duration-500", on(1))}>
              <span className={cn("flex size-6 shrink-0 items-center justify-center", tone)}>
                <Icon className="size-3.5" />
              </span>
              <span className="flex flex-col gap-1">
                <span className="text-[0.625rem] text-ink">
                  [{i + 1}] {label}
                </span>
                <span className="h-1.5 w-20 bg-ink/10" />
                <span className="h-1.5 w-14 bg-ink/10" />
              </span>
            </div>
          ))}
          <div className={cn("mt-auto border border-ink/10 p-2 transition-opacity duration-500", on(3))}>
            <p className="text-[0.625rem] text-ink">Share my summary with this lawyer</p>
            <div className="mt-2 flex items-center justify-between">
              <span className="font-mono text-[0.5625rem] text-ink/65">{step === 3 ? "Shared" : "Not shared"}</span>
              <span className={cn("relative h-4 w-7 transition-colors duration-500", step === 3 ? "bg-cobalt" : "bg-ink/20")}>
                <span className={cn("absolute top-0.5 size-3 bg-paper transition-all duration-500", step === 3 ? "left-3.5" : "left-0.5")} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
