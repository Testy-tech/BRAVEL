"use client";

import { useRef } from "react";

import {
  PrivacyPortrait,
  SourcesPortrait,
  VerifiedPortrait,
} from "@/components/marketing/illustrations/rail-art";
import { gsap, motionOK, SplitText, useGSAP } from "@/lib/marketing/gsap";

const items = [
  {
    title: "Verified lawyers",
    body: "Every lawyer is checked before clients can see them, and only appears where they actually practise.",
    Art: VerifiedPortrait,
  },
  {
    title: "Sources you can check",
    body: "Answers come only from statutes and judgments in our library, each credited and linked to the original.",
    Art: SourcesPortrait,
  },
  {
    title: "Your data, your say",
    body: "Hosted in the EU, kept to a minimum and never used to train models. Nothing is shared without your consent.",
    Art: PrivacyPortrait,
  },
];

export function Toolkit() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const split = SplitText.create("[data-toolkit-title]", { type: "lines,words", mask: "lines" });
        gsap.from(split.words, {
          yPercent: 110,
          duration: 1.2,
          stagger: 0.06,
          ease: "expo.out",
          scrollTrigger: { trigger: "[data-toolkit-title]", start: "top 80%" },
        });
        gsap.utils.toArray<HTMLElement>("[data-parallax]").forEach((el) => {
          gsap.fromTo(
            el,
            { yPercent: -6 },
            {
              yPercent: 6,
              ease: "none",
              scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
            },
          );
        });
        return () => split.revert();
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} aria-labelledby="toolkit-title" className="border-t border-ink/10 pt-24 lg:pt-32">
      <p className="eyebrow text-center">[06] Under the hood</p>
      <h2
        id="toolkit-title"
        data-toolkit-title
        className="mx-auto mt-6 max-w-[14ch] px-4 text-center text-[clamp(2.75rem,7vw,6.5rem)] leading-[0.95] tracking-[-0.05em] text-ink"
      >
        Built on trust, from the first question
      </h2>
      <ul className="mt-16 grid gap-px border-t border-ink/10 bg-ink/10 md:grid-cols-3 lg:mt-24">
        {items.map(({ title, body, Art }, index) => (
          <li key={title} className="bg-paper pb-10">
            <div className="relative aspect-[4/5] overflow-hidden">
              <div data-parallax className="relative -top-[8%] h-[116%]">
                <Art className="size-full" />
              </div>
            </div>
            <p className="mt-5 px-4 font-mono text-[0.6875rem] text-ink/45 lg:px-6">{String(index + 1).padStart(2, "0")}</p>
            <h3 className="mt-1 px-4 text-xl tracking-[-0.03em] text-ink lg:px-6">{title}</h3>
            <p className="mt-2 max-w-sm px-4 text-sm text-ink/70 lg:px-6">{body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
