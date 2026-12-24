"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  SplitText,
  WP_EASE,
} from "@/lib/gsap";
import { GsapCounter, KineticMarquee } from "@/components/gsap/MotionPrimitives";

const MANIFESTO_TEXT =
  "We build quiet uniforms for loud cities. Every runner, heavyweight tee, and structured carryall is drafted with disciplined geometry, breathable natural fibers, and zero seasonal noise.";

const PILLARS = [
  {
    num: "01",
    title: "Material Honesty",
    body: "Combed organic cotton, full-grain leather, and breathable engineered knits sourced for multi-year durability.",
    img: "/images/brand/cloths.jpg",
  },
  {
    num: "02",
    title: "Kinetic Fit",
    body: "Footwear tested across city pavement and studio floors for immediate break-in comfort without losing sharp silhouette.",
    img: "/images/brand/shoesman.jpg",
  },
  {
    num: "03",
    title: "Built to Outlast",
    body: "Limited numbered drops rather than wasteful overproduction. Clean proportions that stay relevant beyond a single season.",
    img: "/images/brand/bags.jpg",
  },
];

export function AboutManifesto() {
  const rootRef = useRef<HTMLElement>(null);
  const manifestoRef = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    registerGsap();
    if (!rootRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-ab-hero]", {
        y: 50,
        opacity: 0,
        stagger: 0.1,
        duration: 0.95,
        ease: WP_EASE.expo,
      });

      // Scroll-scrubbed reading manifesto
      let split: SplitText | null = null;
      if (manifestoRef.current) {
        split = new SplitText(manifestoRef.current, { type: "words" });
        gsap.fromTo(
          split.words,
          { opacity: 0.16 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: "none",
            scrollTrigger: {
              trigger: manifestoRef.current,
              start: "top 78%",
              end: "bottom 52%",
              scrub: 0.4,
            },
          }
        );
      }

      gsap.utils.toArray<HTMLElement>("[data-ab-pillar]").forEach((el) => {
        gsap.from(el, {
          y: 54,
          opacity: 0,
          duration: 0.9,
          ease: WP_EASE.expo,
          scrollTrigger: {
            trigger: el,
            start: "top 82%",
            once: true,
          },
        });
      });

      return () => split?.revert();
    }, rootRef);

    return () => ctx.revert();
  }, []);

  return (
    <main ref={rootRef} className="bg-[#09090b] text-[#f7f5f0] min-h-screen overflow-hidden">
      {/* Dark Typographic Opening */}
      <section className="max-w-7xl mx-auto px-6 pt-32 pb-20 space-y-8">
        <span
          data-ab-hero
          className="inline-flex items-center gap-2 text-[11px] font-brand-mono uppercase tracking-[0.25em] text-[#c8ff00]"
        >
          <span className="w-2 h-2 rounded-full bg-[#c8ff00]" />
          Who We Are — Brand Manifesto
        </span>
        <h1
          data-ab-hero
          className="font-display font-black text-[clamp(3rem,8vw,7rem)] leading-[0.88] tracking-[-0.05em] max-w-5xl"
        >
          Calm design for relentless motion.
        </h1>
        <p
          data-ab-hero
          className="text-sm sm:text-base text-white/60 font-brand-mono max-w-xl"
        >
          Founded as an independent studio blending streetwear utility with
          architectural simplicity.
        </p>
      </section>

      <div className="border-y border-white/10 py-4 text-xs font-brand-mono uppercase tracking-[0.25em] text-white/50">
        <KineticMarquee
          reverse
          speed={28}
          items={["Design First", "Small Batch", "Zero Noise", "World Peace Studio"]}
        />
      </div>

      {/* Scroll-Scrubbed Reading Manifesto */}
      <section className="max-w-5xl mx-auto px-6 py-28">
        <p
          ref={manifestoRef}
          className="font-display font-bold text-[clamp(1.85rem,4.2vw,3.6rem)] leading-[1.18] tracking-[-0.03em]"
        >
          {MANIFESTO_TEXT}
        </p>
      </section>

      {/* Metrics Band */}
      <section className="border-y border-white/10 py-16 px-6 bg-white/[0.02]">
        <div className="max-w-6xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 font-brand-mono text-center">
          <div>
            <p className="text-4xl sm:text-5xl font-black text-[#c8ff00]">
              <GsapCounter value={12} suffix="+" />
            </p>
            <p className="text-[11px] uppercase tracking-widest text-white/50 mt-2">
              Core Silhouettes
            </p>
          </div>
          <div>
            <p className="text-4xl sm:text-5xl font-black">
              <GsapCounter value={100} suffix="%" />
            </p>
            <p className="text-[11px] uppercase tracking-widest text-white/50 mt-2">
              Organic Cotton
            </p>
          </div>
          <div>
            <p className="text-4xl sm:text-5xl font-black">
              <GsapCounter value={4.8} decimals={1} />
            </p>
            <p className="text-[11px] uppercase tracking-widest text-white/50 mt-2">
              Average Rating
            </p>
          </div>
          <div>
            <p className="text-4xl sm:text-5xl font-black text-[#c8ff00]">
              <GsapCounter value={24} suffix="h" />
            </p>
            <p className="text-[11px] uppercase tracking-widest text-white/50 mt-2">
              Dispatch Window
            </p>
          </div>
        </div>
      </section>

      {/* Alternating Pillars */}
      <section className="max-w-7xl mx-auto px-6 py-24 space-y-20">
        {PILLARS.map((pillar, i) => (
          <div
            key={pillar.num}
            data-ab-pillar
            className={`grid grid-cols-1 md:grid-cols-2 gap-10 items-center ${
              i % 2 === 1 ? "md:direction-rtl" : ""
            }`}
          >
            <div className={i % 2 === 1 ? "md:order-2" : ""}>
              <div className="aspect-[16/11] rounded-[28px] overflow-hidden border border-white/10">
                <img
                  src={pillar.img}
                  alt={pillar.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
            <div className={`space-y-4 ${i % 2 === 1 ? "md:order-1" : ""}`}>
              <span className="text-xs font-brand-mono text-[#c8ff00] tracking-[0.2em]">
                PILLAR {pillar.num}
              </span>
              <h2 className="font-display text-3xl sm:text-5xl font-black">
                {pillar.title}
              </h2>
              <p className="text-white/65 leading-relaxed max-w-md">
                {pillar.body}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="text-center pb-24 px-6">
        <Link href="/items/all-items" className="wp-button-acid">
          Explore the Collection &rarr;
        </Link>
      </section>
    </main>
  );
}
