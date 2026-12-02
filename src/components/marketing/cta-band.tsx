"use client";

import Link from "next/link";
import { useId, useRef } from "react";

import { ArrowRightIcon } from "@/components/marketing/icons";
import { routes } from "@/config/site";
import { gsap, motionOK, useGSAP } from "@/lib/marketing/gsap";

/**
 * Big artwork band: adire-style motifs pushed through an animated displacement filter,
 * so the pattern (and the words) ripple like cloth. The distortion eases off as it scrolls in.
 */
export function CtaBand() {
  const ref = useRef<HTMLElement>(null);
  const uid = useId().replace(/:/g, "");
  const filterId = `warp-${uid}`;

  useGSAP(
    () => {
      const root = ref.current;
      if (!root) return;
      const turbulence = root.querySelector("feTurbulence");
      const displace = root.querySelector("feDisplacementMap");
      const mm = gsap.matchMedia();
      mm.add(motionOK, () => {
        if (turbulence) {
          gsap.to(turbulence, {
            attr: { baseFrequency: "0.006 0.022" },
            duration: 7,
            ease: "sine.inOut",
            yoyo: true,
            repeat: -1,
          });
        }
        if (displace) {
          gsap.fromTo(
            displace,
            { attr: { scale: 120 } },
            {
              attr: { scale: 16 },
              ease: "none",
              scrollTrigger: { trigger: root, start: "top bottom", end: "center center", scrub: 0.5 },
            },
          );
        }
      });
      mm.add("(prefers-reduced-motion: reduce)", () => {
        if (displace) displace.setAttribute("scale", "20");
      });
    },
    { scope: ref },
  );

  return (
    <section ref={ref} aria-label="Get started" className="border-t border-ink/10 px-4 pt-10 lg:px-8">
      <div className="relative overflow-hidden bg-[#9fc8ff]">
        <svg viewBox="0 0 1200 560" className="block h-auto w-full" aria-hidden="true">
          <defs>
            <filter id={filterId} x="-10%" y="-10%" width="120%" height="120%">
              <feTurbulence type="fractalNoise" baseFrequency="0.01 0.035" numOctaves="2" seed="7" />
              <feDisplacementMap in="SourceGraphic" scale="60" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>
          <g filter={`url(#${filterId})`}>
            <rect x="-40" y="-40" width="1280" height="640" fill="#9fc8ff" />
            {/* concentric frame */}
            {[0, 1, 2].map((i) => (
              <rect
                key={i}
                x={40 + i * 46}
                y={40 + i * 46}
                width={1120 - i * 92}
                height={480 - i * 92}
                fill="none"
                stroke="#b43a17"
                strokeWidth="24"
              />
            ))}
            {/* adire circles either side of the words */}
            {[250, 950].map((cx) => (
              <g key={cx} fill="none" stroke="#b43a17" strokeWidth="14">
                <circle cx={cx} cy="280" r="70" />
                <circle cx={cx} cy="280" r="38" />
                <circle cx={cx} cy="280" r="8" fill="#b43a17" />
              </g>
            ))}
            <text
              x="600"
              y="268"
              textAnchor="middle"
              fontFamily="var(--font-sans)"
              fontSize="118"
              fontWeight="500"
              letterSpacing="-5"
              fill="#b43a17"
            >
              Go on,
            </text>
            <text
              x="600"
              y="384"
              textAnchor="middle"
              fontFamily="var(--font-sans)"
              fontSize="118"
              fontWeight="500"
              letterSpacing="-5"
              fill="#b43a17"
            >
              ask it.
            </text>
          </g>
        </svg>
      </div>
      <Link
        href={`${routes.signUp}?role=client`}
        className="group flex h-16 items-center justify-center gap-3 bg-cobalt text-2xl tracking-[-0.03em] text-paper outline-none transition-colors duration-300 hover:bg-cobalt-deep focus-visible:ring-4 focus-visible:ring-ink/40 lg:h-20 lg:text-3xl"
      >
        <span>Find a lawyer</span>
        <ArrowRightIcon className="size-7 -translate-x-2 opacity-0 transition-all duration-500 group-hover:translate-x-0 group-hover:opacity-100" />
      </Link>
      <h2 className="sr-only">Go on, ask it.</h2>
    </section>
  );
}
