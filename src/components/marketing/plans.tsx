"use client";

import Link from "next/link";
import { useRef } from "react";

import { sectionIds } from "@/components/marketing/content";
import { routes } from "@/config/site";
import { gsap, motionOK, useGSAP } from "@/lib/marketing/gsap";
import { cn } from "@/lib/utils";

/**
 * Pricing is not decided yet (see docs/roadmap.md, "Decisions"), so this section makes no
 * price claims for lawyers or firms. Update the copy once the business model is agreed.
 */
const plans = [
  {
    eyebrow: "Clients",
    price: "Free",
    note: "Always free to ask",
    blurb: "General legal information in plain language, with sources, and a way to reach a verified lawyer.",
    cta: { label: "I need legal help", href: `${routes.signUp}?role=client` },
    points: ["Plain-language answers", "Every source shown", "Matched with verified lawyers", "You control what is shared"],
    featured: false,
  },
  {
    eyebrow: "Lawyers",
    price: "Early access",
    note: "Free while we build",
    blurb: "Research grounded in statutes and judgments, drafting templates and a verified profile clients can find.",
    cta: { label: "Join as a lawyer", href: `${routes.signUp}?role=lawyer` },
    points: ["Research chat with citations", "Jurisdiction-specific templates", "Case summaries", "Verified profile and client requests"],
    featured: true,
  },
  {
    eyebrow: "Firms",
    price: "Custom",
    note: "For chambers and firms",
    blurb: "Several lawyers under one organisation, with shared templates and one place to manage requests.",
    cta: { label: "Register interest", href: `${routes.signUp}?role=lawyer` },
    points: ["Everything for lawyers", "Firm-wide templates", "Team management", "Priority onboarding"],
    featured: false,
  },
];

export function Plans() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        gsap.from("[data-plan]", {
          y: 60,
          opacity: 0,
          duration: 1.1,
          stagger: 0.1,
          ease: "expo.out",
          scrollTrigger: { trigger: "[data-plans]", start: "top 80%" },
        });
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} id={sectionIds.pricing} aria-labelledby="pricing-title" className="border-t border-ink/10 px-4 pt-4 pb-20 lg:px-8">
      <p className="eyebrow">[05] Pricing</p>
      <div className="mt-6 flex items-end justify-between gap-6">
        <h2 id="pricing-title" className="text-[clamp(2rem,4vw,3.5rem)] leading-none tracking-[-0.04em] text-ink">
          Free to ask. Fair to practise.
        </h2>
        <Link
          href={routes.signUp}
          className="hidden h-11 shrink-0 items-center bg-ink px-6 text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:bg-cobalt sm:inline-flex"
        >
          Create an account
        </Link>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-2 bg-paper-deep px-3 py-2 text-xs text-ink/70">
        <span>Early access</span>
        <span>Pricing for lawyers and firms will be announced before launch.</span>
      </div>

      <div data-plans className="mt-px grid gap-px bg-ink/10 md:grid-cols-3">
        {plans.map((plan) => (
          <article
            key={plan.eyebrow}
            data-plan
            className={cn("group flex flex-col p-6 transition-colors duration-500", plan.featured ? "bg-lime" : "bg-paper hover:bg-white")}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-mono text-[0.6875rem] tracking-[0.1em] text-ink/70">{plan.eyebrow}</p>
              {plan.featured ? <span className="bg-paper px-2 py-1 font-mono text-[0.625rem] tracking-[0.08em] text-ink">Recommended</span> : null}
            </div>
            <p className="mt-10 text-[clamp(2.25rem,3.4vw,3rem)] leading-none tracking-[-0.04em] text-ink">{plan.price}</p>
            <p className="mt-1 font-mono text-[0.6875rem] text-ink/55">{plan.note}</p>
            <p className="mt-6 min-h-[4.5rem] text-sm text-ink/80">{plan.blurb}</p>
            <Link
              href={plan.cta.href}
              className="mt-6 flex h-10 items-center justify-center bg-ink text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:bg-cobalt"
            >
              {plan.cta.label}
            </Link>
            <p className="eyebrow mt-6 text-ink/55">Highlights</p>
            <ul className="mt-2 flex flex-col gap-1.5 text-sm text-ink/85">
              {plan.points.map((p) => (
                <li key={p} className="flex items-center gap-2">
                  <span className="size-1.5 bg-ink" aria-hidden="true" />
                  {p}
                </li>
              ))}
            </ul>
          </article>
        ))}
      </div>
    </section>
  );
}
