"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Flip } from "gsap/Flip";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";

let registered = false;

export function registerGsap() {
  if (typeof window === "undefined" || registered) return gsap;
  gsap.registerPlugin(ScrollTrigger, Flip, SplitText, ScrambleTextPlugin);
  registered = true;
  return gsap;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const WP_EASE = {
  expo: "expo.out",
  power: "power4.out",
  smooth: "power3.out",
  elastic: "elastic.out(1, 0.55)",
  back: "back.out(1.6)",
} as const;

export { gsap, ScrollTrigger, Flip, SplitText, ScrambleTextPlugin };
