"use client";

import Link from "next/link";
import { useRef } from "react";

import { OfinMark } from "@/components/brand/ofin-mark";
import { CloseIcon } from "@/components/marketing/icons";
import { FindLawyerScene, ResearchScene } from "@/components/marketing/illustrations/feature-scenes";
import { routes, siteConfig } from "@/config/site";
import { gsap, motionOK, useGSAP } from "@/lib/marketing/gsap";
import { cn } from "@/lib/utils";

/** Big cropped wordmark on coral, like a poster corner. */
function WordmarkArt({ className }: { className?: string }) {
  const word = siteConfig.name.toUpperCase();
  return (
    <svg viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice" className={className} aria-hidden="true">
      <rect width="400" height="200" fill="#ff5b3a" />
      <g fontFamily="var(--font-sans)" fontWeight="500" fontSize="150" letterSpacing="-8">
        <text x="-14" y="128" fill="#151515" opacity="0.9" transform="translate(6 6)">
          {word}
        </text>
        <text x="-14" y="128" fill="#c9c6bd">
          {word}
        </text>
        <text x="40" y="262" fill="#151515" opacity="0.9" transform="translate(6 6)">
          {word}
        </text>
        <text x="40" y="262" fill="#c9c6bd">
          {word}
        </text>
      </g>
    </svg>
  );
}


/**
 * Full-screen auth frame: a 5 × 3 grid of hairline cells with brand art in three of them
 * and the form in the centre. On small screens it collapses to a simple column.
 */
export function AuthStage({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });
        tl.from("[data-auth-line]", { scaleX: 0, duration: 1.2, stagger: 0.05, transformOrigin: "left center" }, 0)
          .from("[data-auth-vline]", { scaleY: 0, duration: 1.2, stagger: 0.05, transformOrigin: "center top" }, 0)
          .fromTo(
            "[data-auth-art]",
            { clipPath: "inset(0% 0% 100% 0%)" },
            { clipPath: "inset(0% 0% 0% 0%)", duration: 1.2, stagger: 0.12 },
            0.15,
          )
          .from("[data-auth-card]", { y: 28, opacity: 0, duration: 1 }, 0.25)
          .from("[data-auth-fade]", { opacity: 0, duration: 0.8, stagger: 0.08 }, 0.5);
      });
    },
    { scope: ref },
  );

  return (
    <div ref={ref} className="relative flex min-h-svh flex-1 flex-col bg-paper text-ink">
      {/* Desktop grid lines (decorative) */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden lg:block">
        <span data-auth-line className={cn("absolute inset-x-0 top-[7.5rem] h-px bg-ink/10")} />
        <span data-auth-line className={cn("absolute inset-x-0 bottom-[7.5rem] h-px bg-ink/10")} />
        {["16%", "30%", "70%", "80%"].map((left) => (
          <span key={left} data-auth-vline className="absolute inset-y-0 w-px bg-ink/10" style={{ left }} />
        ))}
      </div>

      {/* Top row */}
      <header className="relative z-10 flex h-16 items-center justify-between border-b px-4 lg:h-[7.5rem] lg:items-start lg:border-b-0 lg:px-0">
        <Link
          data-auth-fade
          href={routes.home}
          className="inline-flex items-center gap-2 rounded-md text-xl font-medium tracking-[-0.04em] outline-none focus-visible:ring-3 focus-visible:ring-cobalt/40 lg:mt-8 lg:ml-8"
        >
          <OfinMark className="size-6" />
          {siteConfig.name}
        </Link>
        <div data-auth-art className="absolute top-0 right-0 hidden h-full w-[20%] overflow-hidden lg:block">
          <WordmarkArt className="size-full" />
        </div>
        <Link
          href={routes.home}
          className="relative inline-flex size-10 items-center justify-center rounded-md text-ink outline-none hover:bg-ink/5 focus-visible:ring-3 focus-visible:ring-cobalt/40 lg:mt-6 lg:mr-6 lg:hover:bg-paper/30"
        >
          <CloseIcon className="size-5" />
          <span className="sr-only">Back to the {siteConfig.name} homepage</span>
        </Link>
      </header>

      {/* Middle row */}
      <div className="relative flex flex-1 lg:grid lg:grid-cols-[16%_14%_40%_10%_20%]">
        <div data-auth-art className="hidden overflow-hidden lg:col-start-1 lg:block">
          <FindLawyerScene className="size-full" />
        </div>
        <main
          id="main"
          data-auth-card
          className="relative flex w-full flex-col justify-center bg-white px-5 py-10 sm:px-10 lg:col-start-3 lg:w-auto lg:px-12 lg:py-14 lg:shadow-[0_40px_80px_-50px_rgb(21_21_21/0.35)]"
        >
          <div className="auth-scope mx-auto w-full max-w-[25rem]">{children}</div>
        </main>
      </div>

      {/* Bottom row */}
      <footer className="relative flex min-h-[7.5rem] items-center justify-center border-t px-4 py-6 lg:border-t-0">
        <p data-auth-fade className="max-w-xs text-center text-xs leading-relaxed text-ink/65">
          By using {siteConfig.name}, you agree to our{" "}
          <Link href={routes.terms} className="font-medium text-ink underline-offset-4 hover:underline">
            Terms of Service
          </Link>{" "}
          and acknowledge our{" "}
          <Link href={routes.privacy} className="font-medium text-ink underline-offset-4 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>
        <div data-auth-art className="absolute right-0 bottom-0 hidden h-full w-[20%] overflow-hidden lg:block">
          <ResearchScene className="size-full" />
        </div>
      </footer>
    </div>
  );
}
