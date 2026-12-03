"use client";

import { useRef } from "react";

import { siteConfig } from "@/config/site";
import { gsap, motionOK, SplitText, useGSAP } from "@/lib/motion/gsap";

/** Big statement whose words fill in as you scroll past. */
export function Statement() {
  const ref = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const split = SplitText.create("[data-statement]", { type: "words", tag: "span", aria: "none", wordsClass: "will-change-[opacity]" });
        gsap.fromTo(
          split.words,
          { opacity: 0.65 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.08,
            scrollTrigger: { trigger: "[data-statement]", start: "top 80%", end: "bottom 45%", scrub: true },
          },
        );
        return () => split.revert();
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} aria-labelledby="statement-label" className="border-t border-ink/10 px-4 pt-4 pb-32 lg:px-8 lg:pb-48">
      <p id="statement-label" className="eyebrow">
        [01] Answers you can check
      </p>
      <div className="mt-20 grid lg:mt-28 lg:grid-cols-2">
        <p
          data-statement
          className="text-[clamp(1.75rem,3.2vw,3rem)] leading-[1.08] tracking-[-0.035em] text-pretty text-ink lg:col-start-2"
        >
          Most legal search stops at a list of links. {siteConfig.name} answers from the actual statutes and judgments,
          shows you every source, and when you need a person, connects you with a verified lawyer who practises where
          you live.
        </p>
      </div>
    </section>
  );
}
