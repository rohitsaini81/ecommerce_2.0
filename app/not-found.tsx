"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";

export default function NotFound() {
  const codeRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    registerGsap();
    if (!codeRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.to(codeRef.current, {
        duration: 1.0,
        scrambleText: {
          text: "404",
          chars: "0123456789#?!",
          speed: 0.4,
        },
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <main className="min-h-[85vh] bg-[#0b0b0c] text-[#f7f5f0] flex items-center justify-center px-6 pt-24">
      <div className="max-w-lg text-center space-y-5">
        <span className="text-[11px] font-brand-mono uppercase tracking-[0.25em] text-[#c8ff00]">
          Signal Lost
        </span>
        <h1
          ref={codeRef}
          className="font-display font-black text-[clamp(5rem,18vw,10rem)] leading-none tracking-[-0.06em]"
        >
          404
        </h1>
        <p className="text-white/60 text-sm font-brand-mono">
          This route or silhouette doesn&apos;t exist in Drop 04.
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <Link href="/" className="wp-button-acid">
            Back Home
          </Link>
          <Link
            href="/items/all-items"
            className="wp-button-ghost border-white/25 text-white hover:bg-white hover:text-black"
          >
            Browse Shop
          </Link>
        </div>
      </div>
    </main>
  );
}
