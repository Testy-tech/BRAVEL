"use client";

import Link from "next/link";
import { useRef, useState } from "react";

import { features, sectionIds } from "@/components/marketing/content";
import { ArrowRightIcon } from "@/components/marketing/icons";
import { routes } from "@/config/site";
import { gsap, ScrollTrigger, useGSAP } from "@/lib/marketing/gsap";
import { cn } from "@/lib/utils";

/**
 * "What you can do": the list on the left, the illustration on the right. On desktop the
 * section pins and scrolling steps through the items; on small screens it is a plain stack.
 */
export function FeaturesPinned() {
  const ref = useRef<HTMLElement>(null);
  const [active, setActive] = useState(0);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(min-width: 1024px) and (prefers-reduced-motion: no-preference)", () => {
        const st = ScrollTrigger.create({
          trigger: "[data-features-pin]",
          start: "top top+=52",
          end: () => `+=${window.innerHeight * (features.length - 0.4)}`,
          pin: true,
          pinSpacing: true,
          onUpdate: (self) => {
            const i = Math.min(features.length - 1, Math.floor(self.progress * features.length));
            setActive((prev) => (prev === i ? prev : i));
          },
        });
        return () => st.kill();
      });
    },
    { scope: ref },
  );

  // Wipe the new illustration in over the previous one; ease the copy in.
  const prev = useRef(0);
  useGSAP(
    () => {
      if (prev.current === active) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const scenes = gsap.utils.toArray<HTMLElement>("[data-feature-scene]");
      scenes.forEach((scene, i) => gsap.set(scene, { zIndex: i === active ? 2 : i === prev.current ? 1 : 0 }));
      const scene = scenes[active];
      gsap.fromTo(
        scene,
        { clipPath: "inset(100% 0% 0% 0%)" },
        { clipPath: "inset(0% 0% 0% 0%)", duration: reduce ? 0 : 0.9, ease: "expo.inOut" },
      );
      gsap.fromTo(scene.firstElementChild, { scale: 1.12 }, { scale: 1, duration: reduce ? 0 : 1.3, ease: "expo.out" });
      if (!reduce) {
        gsap.fromTo("[data-feature-copy]", { y: 14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, ease: "expo.out" });
      }
      prev.current = active;
    },
    { dependencies: [active], scope: ref },
  );

  const current = features[active];

  return (
    <section ref={ref} id={sectionIds.features} aria-labelledby="features-label" className="border-t border-ink/10">
      <div data-features-pin className="bg-paper px-4 pt-4 pb-8 lg:flex lg:h-[calc(100svh-var(--spacing-nav))] lg:flex-col lg:px-8">
        <p id="features-label" className="eyebrow">
          [02] What you can do
        </p>

        {/* Desktop: pinned list + stage */}
        <div className="mt-6 hidden min-h-0 flex-1 grid-cols-[minmax(0,0.9fr)_minmax(0,1.4fr)] gap-10 lg:grid">
          <div className="flex flex-col justify-between">
            <ol className="flex flex-col">
              {features.map((f, i) => (
                <li key={f.title}>
                  <button
                    type="button"
                    onClick={() => setActive(i)}
                    aria-current={i === active ? "true" : undefined}
                    className={cn(
                      "rounded-sm text-left text-[clamp(1.5rem,2.3vw,2.4rem)] leading-[1.12] tracking-[-0.035em] outline-none transition-colors duration-500 focus-visible:ring-3 focus-visible:ring-cobalt/40",
                      i === active ? "text-ink" : "text-ink/20 hover:text-ink/50",
                    )}
                  >
                    <span className="mr-3 inline-block w-7 align-top font-mono text-[0.6875rem] tracking-normal text-ink/40">
                      {String(i + 1).padStart(2, "0")}
                    </span>
                    {f.title}
                  </button>
                </li>
              ))}
            </ol>
            <div data-feature-copy className="max-w-sm pb-2">
              <p className="mb-2 font-mono text-[0.6875rem] tracking-[0.12em] text-ink/55 uppercase">{current.audience}</p>
              <p className="text-lg leading-snug text-ink/85">{current.description}</p>
            </div>
          </div>

          <div className="flex min-h-0 flex-col">
            <div className="relative min-h-0 flex-1 overflow-hidden bg-ink">
              {features.map(({ title, Scene }, i) => (
                <div
                  key={title}
                  data-feature-scene
                  className="absolute inset-0 overflow-hidden"
                  style={{ zIndex: i === 0 ? 2 : 0 }}
                >
                  <div className="size-full">
                    <Scene className="size-full" />
                  </div>
                </div>
              ))}
              <Link
                href={routes.signUp}
                className="absolute top-0 right-0 z-10 bg-ink px-4 py-2.5 text-sm text-paper outline-none transition-colors hover:bg-cobalt focus-visible:bg-cobalt"
              >
                Get started
              </Link>
              <div className="absolute bottom-3 left-3 z-10 flex gap-1" aria-hidden="true">
                {features.map((f, i) => (
                  <span
                    key={f.title}
                    className={cn("h-1 transition-all duration-500", i === active ? "w-8 bg-paper" : "w-3 bg-paper/40")}
                  />
                ))}
              </div>
            </div>
            <a
              href="#how-it-works"
              className="group mt-3 inline-flex w-fit items-center gap-2 text-sm text-ink underline underline-offset-4"
            >
              See how it works
              <ArrowRightIcon className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </a>
          </div>
        </div>

        {/* Mobile / reduced: stacked cards */}
        <ul className="mt-6 flex flex-col gap-10 lg:hidden">
          {features.map(({ title, description, audience, Scene }) => (
            <li key={title}>
              <div className="aspect-[4/3] overflow-hidden">
                <Scene className="size-full" />
              </div>
              <p className="mt-4 font-mono text-[0.6875rem] tracking-[0.12em] text-ink/55 uppercase">{audience}</p>
              <h3 className="mt-1 text-2xl tracking-[-0.03em] text-ink">{title}</h3>
              <p className="mt-2 text-ink/80">{description}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
