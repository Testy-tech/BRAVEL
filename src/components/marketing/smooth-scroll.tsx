"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Lenis from "lenis";

import { gsap, ScrollTrigger } from "@/lib/marketing/gsap";

const LenisContext = createContext<Lenis | null>(null);

/** The page's Lenis instance, or null when smooth scrolling is off (reduced motion). */
export function useLenis() {
  return useContext(LenisContext);
}

/** Scroll to an element id, through Lenis when it is running. */
export function scrollToId(lenis: Lenis | null, id: string) {
  const target = document.getElementById(id);
  if (!target) return false;
  if (lenis) {
    lenis.scrollTo(target, { offset: -52, duration: 1.4 });
  } else {
    target.scrollIntoView({ behavior: "auto", block: "start" });
  }
  return true;
}

/**
 * Lenis smooth scrolling, driven by GSAP's ticker so ScrollTrigger stays in sync.
 * Turned off entirely when the user prefers reduced motion.
 */
export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const [lenis, setLenis] = useState<Lenis | null>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const instance = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: false });
    const tick = (time: number) => instance.raf(time * 1000);

    instance.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the instance only exists in the browser
    setLenis(instance);

    return () => {
      gsap.ticker.remove(tick);
      instance.destroy();
      setLenis(null);
    };
  }, []);

  return <LenisContext.Provider value={lenis}>{children}</LenisContext.Provider>;
}
