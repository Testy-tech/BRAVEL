"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { JurisdictionBadge } from "@/components/jurisdiction/jurisdiction-badge";
import {
  ArrowUpIcon,
  GavelIcon,
  ScalesIcon,
  StatuteIcon,
  VerifiedLawyerIcon,
  DraftIcon,
} from "@/components/marketing/icons";
import { gsap, motionOK, useGSAP } from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";

const tiles = [
  { Icon: StatuteIcon, className: "bg-sun" },
  { Icon: ScalesIcon, className: "bg-lime" },
  { Icon: GavelIcon, className: "bg-blush" },
  { Icon: VerifiedLawyerIcon, className: "bg-lilac" },
  { Icon: DraftIcon, className: "bg-coral" },
];

const chipTones = ["bg-coral", "bg-lilac", "bg-lime", "bg-blush", "bg-sun"];

type HomePromptProps = {
  greetingName: string | null;
  /** Headline split around the animated tile: [before, after]. */
  headline: [string, string];
  placeholder: string;
  suggestions: string[];
  /** Where the question goes, e.g. /research. */
  target: string;
  /** The destination isn't live yet: keep the prompt visible but explain. */
  soon: boolean;
  jurisdictionLabel: string | null;
};

/** The centred "ask" hero on the dashboard. */
export function HomePrompt({
  greetingName,
  headline,
  placeholder,
  suggestions,
  target,
  soon,
  jurisdictionLabel,
}: HomePromptProps) {
  const ref = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const router = useRouter();
  const [value, setValue] = useState("");
  // The last word stays on the same line as the animated tile.
  const headWords = headline[0].split(" ");

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from("[data-home-greet]", { y: 16, opacity: 0, duration: 0.9 })
          .from(
            "[data-home-line]",
            { yPercent: 110, duration: 1.1, stagger: 0.08 },
            0.05,
          )
          .from("[data-home-prompt]", { y: 24, opacity: 0, duration: 1 }, 0.3)
          .from(
            "[data-home-chip]",
            { y: 12, opacity: 0, duration: 0.7, stagger: 0.05 },
            0.5,
          );

        // The inline tile flips through brand icons.
        const items = gsap.utils.toArray<HTMLElement>("[data-tile]");
        gsap.set(items, { y: 0, yPercent: 102 });
        gsap.set(items[0], { yPercent: 0 });
        const cycle = gsap.timeline({ repeat: -1, delay: 1.6 });
        items.forEach((item, i) => {
          const next = items[(i + 1) % items.length];
          cycle
            .to(item, { yPercent: -102, duration: 0.7, ease: "expo.inOut" })
            .fromTo(
              next,
              { yPercent: 102 },
              { yPercent: 0, duration: 0.7, ease: "expo.inOut" },
              "<",
            )
            .to({}, { duration: 1.4 });
        });
      });
    },
    { scope: ref },
  );

  function submit(question: string) {
    const q = question.trim();
    if (!q || soon) return;
    router.push(`${target}?q=${encodeURIComponent(q)}`);
  }

  return (
    <div ref={ref}>
      {/* Greeting + headline */}
      <div className="border-b border-ink/10">
        <div className="mx-auto max-w-[46rem] border-x border-ink/10 px-4 pt-14 pb-10 text-center sm:px-6 sm:pt-20 sm:pb-12">
          <p data-home-greet className="text-sm text-ink/70">
            {greetingName ? `Welcome back, ${greetingName}` : "Welcome back"}
          </p>
          <h1 className="mt-4 text-[clamp(2.5rem,4.6vw,3.25rem)] leading-[1.02] tracking-[-0.045em] text-ink">
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-home-line className="block">
                {headWords.slice(0, -1).join(" ")}{" "}
                <span className="whitespace-nowrap">
                  {headWords.at(-1)}{" "}
                  <span
                    aria-hidden="true"
                    className="relative mx-[0.08em] inline-block size-[0.86em] overflow-hidden align-[-0.1em]"
                  >
                    {tiles.map(({ Icon, className }, i) => (
                      <span
                        key={i}
                        data-tile
                        style={
                          i > 0 ? { transform: "translateY(102%)" } : undefined
                        }
                        className={cn(
                          "absolute inset-0 flex items-center justify-center",
                          className,
                          i > 0 && "motion-reduce:hidden",
                        )}
                      >
                        <Icon className="size-[62%]" />
                      </span>
                    ))}
                  </span>
                </span>
              </span>
            </span>
            <span className="block overflow-hidden pb-[0.06em]">
              <span data-home-line className="block">
                {headline[1]}
              </span>
            </span>
          </h1>
        </div>
      </div>

      {/* Prompt */}
      <div className="border-b border-ink/10">
        <form
          data-home-prompt
          className="mx-auto grid max-w-[46rem] grid-cols-1 border-x sm:grid-cols-[1fr_auto] border-ink/10"
          onSubmit={(e) => {
            e.preventDefault();
            submit(value);
          }}
        >
          <div className="flex min-h-[13rem] flex-col bg-paper-deep sm:min-h-[8.5rem]">
            <label htmlFor="home-prompt" className="sr-only">
              {placeholder}
            </label>
            <textarea
              ref={textareaRef}
              id="home-prompt"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  submit(value);
                }
              }}
              rows={3}
              placeholder={placeholder}
              className="flex-1 resize-none bg-transparent px-4 pt-3.5 text-[0.9375rem] text-ink outline-none placeholder:text-ink/45 focus-visible:bg-white/60"
            />
            <div className="flex flex-wrap items-center gap-2 px-3 pb-3">
              <JurisdictionBadge label={jurisdictionLabel} />
              {soon ? (
                <span className="font-mono text-[0.625rem] tracking-[0.08em] text-ink/50 uppercase">
                  Opening soon
                </span>
              ) : null}
              {/* Phones: the send button sits inside the box. */}
              <button
                type="submit"
                disabled={soon || value.trim().length === 0}
                aria-label="Ask"
                className="ml-auto flex size-11 shrink-0 items-center justify-center bg-cobalt text-paper outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cobalt disabled:cursor-not-allowed disabled:opacity-90 sm:hidden"
              >
                <ArrowUpIcon className="size-6" strokeWidth={1.5} />
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={soon || value.trim().length === 0}
            aria-label="Ask"
            className="hidden w-[7.5rem] items-center justify-center bg-cobalt sm:flex text-paper outline-none transition-colors duration-300 hover:bg-cobalt-deep focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-lime disabled:cursor-not-allowed disabled:hover:bg-cobalt sm:w-[7.5rem]"
          >
            <ArrowUpIcon className="size-11" strokeWidth={1.5} />
          </button>
        </form>
        <div className="mx-auto flex max-w-[46rem] flex-wrap justify-center gap-1 border-x border-ink/10 px-3 pt-3 pb-8 sm:justify-start sm:px-0 sm:pt-1 sm:pb-6">
          {suggestions.map((s, i) => (
            <button
              key={s}
              type="button"
              data-home-chip
              onClick={() => {
                setValue(s);
                textareaRef.current?.focus();
              }}
              className={cn(
                "px-2 py-1 text-[0.8125rem] text-ink outline-none transition-[filter] duration-300 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ink",
                chipTones[i % chipTones.length],
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
