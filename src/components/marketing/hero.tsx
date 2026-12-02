"use client";

import { useRouter } from "next/navigation";
import { Fragment, useEffect, useId, useRef, useState } from "react";

import { examplePrompts, sectionIds, topicChips } from "@/components/marketing/content";
import {
  ArrowUpIcon,
  GavelIcon,
  PlusIcon,
  ScalesIcon,
  StatuteIcon,
  VerifiedLawyerIcon,
} from "@/components/marketing/icons";
import { routes, siteConfig } from "@/config/site";
import { gsap, motionOK, useGSAP } from "@/lib/motion/gsap";
import { cn } from "@/lib/utils";

type Token = { word: string } | { tile: true };

const headline: Token[][] = [
  [{ word: "Ask" }, { word: "the" }, { word: "law" }, { tile: true }, { word: "anything." }],
  [{ word: "Meet" }, { word: "the" }, { word: "lawyer" }, { word: "who" }, { word: "knows" }, { word: "it." }],
];
const headlineText = "Ask the law anything. Meet the lawyer who knows it.";

/** Ring layers under each letter, widest first. Widths in em so they scale with the type. */
const rings = [
  { w: "0.2em", c: "var(--color-ink)" },
  { w: "0.155em", c: "var(--color-paper)" },
  { w: "0.11em", c: "var(--color-ink)" },
  { w: "0.07em", c: "var(--color-paper)" },
];

export function Hero() {
  const rootRef = useRef<HTMLElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from("[data-hero-char]", { yPercent: 70, opacity: 0, rotate: 5, duration: 1.1, stagger: 0.016 }, 0.25)
          .from("[data-hero-tile]", { scale: 0, rotate: -30, duration: 1, ease: "back.out(1.8)" }, 0.6)
          .from("[data-hero-fade]", { y: 24, opacity: 0, duration: 1, stagger: 0.08 }, 0.7);
      });
    },
    { scope: rootRef },
  );

  return (
    <section
      ref={rootRef}
      id={sectionIds.ask}
      className="relative flex min-h-[calc(100svh-var(--spacing-nav))] flex-col items-center justify-center px-4 pt-16 pb-20 text-center lg:px-8"
    >
      <ContourHeadline />
      <p data-hero-fade className="mt-7 max-w-2xl text-lg text-pretty text-ink/80 sm:text-xl">
        Plain-language answers drawn from real statutes and judgments. When you need a person, {siteConfig.name}{" "}
        connects you with a verified lawyer who practises where you live.
      </p>
      <div data-hero-fade className="mt-12 w-full max-w-[44rem]">
        <PromptBox />
      </div>
    </section>
  );
}

function ContourHeadline() {
  const ref = useRef<HTMLHeadingElement>(null);

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const mm = gsap.matchMedia();

      mm.add(motionOK, () => {
        const chars = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-char]"));
        const words = Array.from(root.querySelectorAll<HTMLElement>("[data-hero-word]"));
        const state = new Map<HTMLElement, number>(); // char -> timeout id
        let pointerInside = false;

        const setOn = (el: HTMLElement) => {
          window.clearTimeout(state.get(el));
          if (el.classList.contains("is-on")) return;
          el.classList.add("is-on");
          gsap.to(el.querySelectorAll(".cc-layer"), {
            opacity: 1,
            scale: 1,
            duration: 0.35,
            stagger: 0.035,
            ease: "power2.out",
            overwrite: true,
          });
        };
        const setOff = (el: HTMLElement, delay: number) => {
          window.clearTimeout(state.get(el));
          state.set(
            el,
            window.setTimeout(() => {
              el.classList.remove("is-on");
              gsap.to(el.querySelectorAll(".cc-layer"), {
                opacity: 0,
                duration: 0.5,
                stagger: { each: 0.035, from: "end" },
                ease: "power2.inOut",
                overwrite: true,
              });
            }, delay),
          );
        };

        let frame = 0;
        const onMove = (e: PointerEvent) => {
          pointerInside = true;
          cancelAnimationFrame(frame);
          frame = requestAnimationFrame(() => {
            const radius = Math.max(60, root.getBoundingClientRect().height * 0.28);
            for (const el of chars) {
              const r = el.getBoundingClientRect();
              const dx = e.clientX - (r.left + r.width / 2);
              const dy = e.clientY - (r.top + r.height / 2);
              if (dx * dx + dy * dy < radius * radius) setOn(el);
              else if (el.classList.contains("is-on")) setOff(el, 380);
            }
          });
        };
        const onLeave = () => {
          pointerInside = false;
          chars.forEach((el) => setOff(el, 300));
        };

        // When nobody is pointing at it, sweep a random word now and then.
        const sweep = window.setInterval(() => {
          if (pointerInside || document.hidden) return;
          const word = words[Math.floor(Math.random() * words.length)];
          const letters = Array.from(word.querySelectorAll<HTMLElement>("[data-hero-char]"));
          letters.forEach((el, i) => window.setTimeout(() => setOn(el), i * 70));
          letters.forEach((el, i) => setOff(el, 1500 + i * 70));
        }, 2600);

        root.addEventListener("pointermove", onMove);
        root.addEventListener("pointerleave", onLeave);
        return () => {
          window.clearInterval(sweep);
          cancelAnimationFrame(frame);
          state.forEach((t) => window.clearTimeout(t));
          root.removeEventListener("pointermove", onMove);
          root.removeEventListener("pointerleave", onLeave);
        };
      });
    },
    { scope: ref },
  );

  return (
    <h1
      ref={ref}
      className="max-w-[18ch] text-[clamp(2.75rem,6.3vw,6.75rem)] leading-[0.98] font-medium tracking-[-0.045em] text-ink sm:max-w-none"
    >
      <span className="sr-only">{headlineText}</span>
      <span aria-hidden="true" className="block">
        {headline.map((line, li) => (
          <span key={li} className="block">
            {line.map((token, ti) => (
              <Fragment key={ti}>
                {ti > 0 ? " " : null}
                {"tile" in token ? (
                  <HeadlineTile />
                ) : (
                  <span data-hero-word className="inline-block whitespace-nowrap">
                    {Array.from(token.word).map((ch, ci) => (
                      <span key={ci} data-hero-char className="contour-char">
                        {rings.map((ring) => (
                          <span
                            key={ring.w}
                            className="cc-layer"
                            style={{ "--w": ring.w, "--c": ring.c } as React.CSSProperties}
                          >
                            {ch}
                          </span>
                        ))}
                        <span className="cc-top">{ch}</span>
                      </span>
                    ))}
                  </span>
                )}
              </Fragment>
            ))}
          </span>
        ))}
      </span>
    </h1>
  );
}

const tileFrames = [
  { Icon: ScalesIcon, bg: "bg-blush" },
  { Icon: StatuteIcon, bg: "bg-lime" },
  { Icon: GavelIcon, bg: "bg-lilac" },
  { Icon: VerifiedLawyerIcon, bg: "bg-sun" },
];

/** Small square in the headline that cycles through legal objects. */
function HeadlineTile() {
  const ref = useRef<HTMLSpanElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const frames = gsap.utils.toArray<HTMLElement>("[data-tile-frame]");
        gsap.set(frames.slice(1), { autoAlpha: 0 });
        const tl = gsap.timeline({ repeat: -1, delay: 2 });
        frames.forEach((frame, i) => {
          const next = frames[(i + 1) % frames.length];
          tl.to(frame.querySelector("svg"), { rotate: 90, scale: 0.4, duration: 0.45, ease: "power3.in" }, "+=1.8")
            .to(frame, { autoAlpha: 0, duration: 0.2 }, "<0.3")
            .fromTo(next, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.2, immediateRender: false }, "<")
            .fromTo(
              next.querySelector("svg"),
              { rotate: -90, scale: 0.4 },
              { rotate: 0, scale: 1, duration: 0.7, ease: "back.out(2)", immediateRender: false },
              "<",
            );
        });
      });
    },
    { scope: ref },
  );

  return (
    <span
      ref={ref}
      data-hero-tile
      className="relative mx-[0.04em] inline-block size-[0.78em] translate-y-[0.06em] overflow-hidden align-baseline"
    >
      {tileFrames.map(({ Icon, bg }, i) => (
        <span
          key={i}
          data-tile-frame
          className={cn("absolute inset-0 flex items-center justify-center", bg, i > 0 && "invisible")}
        >
          <Icon className="size-[62%] text-ink" strokeWidth={1.6} />
        </span>
      ))}
    </span>
  );
}

type Role = "client" | "lawyer";

function PromptBox() {
  const router = useRouter();
  const inputId = useId();
  const noteId = useId();
  const rootRef = useRef<HTMLFormElement>(null);
  const [role, setRole] = useState<Role>("client");
  const [value, setValue] = useState("");
  const [placeholder, setPlaceholder] = useState<string>(examplePrompts.client[0]);
  const [queue, setQueue] = useState<readonly string[]>(examplePrompts.client);

  // Type out example questions one character at a time.
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- static placeholder for reduced motion
      setPlaceholder(queue[0]);
      return;
    }
    let item = 0;
    let char = 0;
    let deleting = false;
    let timer: number;
    const step = () => {
      const text = queue[item % queue.length];
      if (!deleting) {
        char += 1;
        setPlaceholder(text.slice(0, char) + "▍");
        if (char >= text.length) {
          deleting = true;
          timer = window.setTimeout(step, 2200);
          return;
        }
        timer = window.setTimeout(step, 34 + Math.random() * 40);
      } else {
        char -= 2;
        setPlaceholder(text.slice(0, Math.max(char, 0)) + "▍");
        if (char <= 0) {
          deleting = false;
          char = 0;
          item += 1;
        }
        timer = window.setTimeout(step, 18);
      }
    };
    timer = window.setTimeout(step, 900);
    return () => window.clearTimeout(timer);
  }, [queue]);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        gsap.to("[data-sticker]", { y: -6, rotate: -9, duration: 1.8, ease: "sine.inOut", yoyo: true, repeat: -1 });
      });
    },
    { scope: rootRef },
  );

  const chooseRole = (next: Role) => {
    setRole(next);
    setQueue(examplePrompts[next]);
  };

  return (
    <form
      ref={rootRef}
      className="text-left"
      onSubmit={(e) => {
        e.preventDefault();
        // Signed in: /start opens Ask or Research with the question. Signed out: sign-up.
        const params = new URLSearchParams({ role, q: value.trim() });
        router.push(`${routes.start}?${params.toString()}`);
      }}
    >
      <div className="mb-3 flex items-center gap-1" role="group" aria-label="I am">
        {(
          [
            ["client", "I need legal help"],
            ["lawyer", "I'm a lawyer"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={role === key}
            onClick={() => chooseRole(key)}
            className={cn(
              "h-8 px-3 text-sm outline-none transition-colors duration-300 focus-visible:ring-3 focus-visible:ring-cobalt/40",
              role === key ? "bg-ink text-paper" : "text-ink/70 hover:bg-paper-deep hover:text-ink",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="relative flex gap-0">
        <div className="relative flex min-h-36 flex-1 flex-col bg-paper-deep sm:min-h-40">
          <label htmlFor={inputId} className="sr-only">
            {role === "client" ? "Describe your legal question" : "Ask a research question"}
          </label>
          <textarea
            id={inputId}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            placeholder={placeholder}
            aria-describedby={noteId}
            rows={3}
            data-lenis-prevent
            className="w-full flex-1 resize-none bg-transparent px-4 pt-4 text-base text-ink outline-none placeholder:text-ink/45 focus-visible:ring-0"
          />
          <div className="flex items-center justify-between px-3 pb-3">
            <span className="inline-flex size-6 items-center justify-center text-ink/50" aria-hidden="true">
              <PlusIcon className="size-4" />
            </span>
            <span className="font-mono text-[0.6875rem] text-ink/45">
              {role === "client" ? "Nigeria · Lagos State" : "Statutes + judgments"}
            </span>
          </div>
        </div>
        <button
          type="submit"
          className="group relative flex aspect-square w-36 shrink-0 items-center justify-center overflow-hidden bg-cobalt text-paper outline-none transition-colors duration-300 hover:bg-cobalt-deep focus-visible:ring-4 focus-visible:ring-ink/40 sm:w-40"
        >
          <span className="sr-only">{role === "client" ? "Ask your question" : "Start researching"}</span>
          <ArrowUpIcon className="size-16 transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:-translate-y-[260%]" strokeWidth={1.5} />
          <ArrowUpIcon className="absolute size-16 translate-y-[260%] transition-transform duration-500 ease-[cubic-bezier(0.65,0,0.35,1)] group-hover:translate-y-0" strokeWidth={1.5} />
        </button>
        <span
          data-sticker
          aria-hidden="true"
          className="pointer-events-none absolute -top-5 right-24 hidden -rotate-6 border border-cobalt bg-paper px-2.5 py-1.5 font-mono text-[0.6875rem] tracking-[0.08em] text-cobalt sm:block"
        >
          Go on, ask it
        </span>
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {topicChips.map((chip) => (
          <button
            key={chip.label}
            type="button"
            onClick={() => {
              const text = role === "client" ? `Ask about ${chip.label.toLowerCase()}…` : `Research ${chip.label.toLowerCase()} law…`;
              setQueue([text]);
              document.getElementById(inputId)?.focus();
            }}
            className={cn(
              "h-7 px-2.5 text-xs text-ink outline-none transition-transform duration-300 hover:-translate-y-0.5 focus-visible:ring-3 focus-visible:ring-cobalt/40",
              chip.className,
            )}
          >
            {chip.label}
          </button>
        ))}
      </div>
      <p id={noteId} className="mt-4 font-mono text-[0.625rem] leading-relaxed tracking-[0.08em] text-ink/55">
        General legal information, not legal advice. Every answer shows its sources.
      </p>
    </form>
  );
}
