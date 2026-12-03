"use client";

import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, SplitText, useGSAP);

/** Media query used to enable heavy motion on larger screens when people have not asked for less. */
export const motionOK = "(prefers-reduced-motion: no-preference) and (min-width: 768px)";

export { gsap, ScrollTrigger, SplitText, useGSAP };
