"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap, prefersReducedMotion, registerGsap } from "@/lib/gsap";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const codeRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    registerGsap();
    if (!codeRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.to(codeRef.current, {
        duration: 0.9,
        scrambleText: {
          text: "ERROR",
          chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ!#",
          speed: 0.5,
        },
      });
    });
    return () => ctx.revert();
  }, []);

  return (
    <main className="min-h-[85vh] bg-[#0b0b0c] text-[#f7f5f0] flex items-center justify-center px-6 pt-24">
      <div className="max-w-md w-full wp-glass-dark rounded-[28px] p-10 text-center space-y-4">
        <p className="text-[11px] font-brand-mono uppercase tracking-[0.25em] text-[#ff3d00]">
          Runtime Fault
        </p>
        <h1
          ref={codeRef}
          className="font-display font-black text-5xl tracking-tight"
        >
          ERROR
        </h1>
        <p className="text-white/65 text-sm font-brand-mono">
          {error.message || "Please try again in a moment."}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-4">
          <button type="button" onClick={() => reset()} className="wp-button-acid">
            Try Again
          </button>
          <Link
            href="/"
            className="wp-button-ghost border-white/25 text-white hover:bg-white hover:text-black"
          >
            Home
          </Link>
        </div>
      </div>
    </main>
  );
}
