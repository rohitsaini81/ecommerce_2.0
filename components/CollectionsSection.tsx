"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { collectionCards } from "@/lib/catalog";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

export function CollectionsSection() {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    registerGsap();
    const section = sectionRef.current;
    if (!section || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-col-head]", {
        y: 36,
        opacity: 0,
        duration: 0.85,
        ease: WP_EASE.expo,
        scrollTrigger: {
          trigger: section,
          start: "top 82%",
          once: true,
        },
      });

      const cards = gsap.utils.toArray<HTMLElement>("[data-col-card]");
      cards.forEach((card, i) => {
        gsap.from(card, {
          clipPath: "inset(22% 0% 0% 0% round 24px)",
          y: 60,
          opacity: 0,
          duration: 1.0,
          delay: i * 0.12,
          ease: WP_EASE.expo,
          scrollTrigger: {
            trigger: section,
            start: "top 78%",
            once: true,
          },
        });

        // Subtle vertical parallax on scroll for center card
        if (i === 1) {
          gsap.to(card, {
            y: -36,
            ease: "none",
            scrollTrigger: {
              trigger: section,
              start: "top bottom",
              end: "bottom top",
              scrub: 0.6,
            },
          });
        }
      });
    }, section);

    return () => ctx.revert();
  }, []);

  const handleCardMove = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (prefersReducedMotion()) return;
    const card = e.currentTarget;
    const rect = card.getBoundingClientRect();
    const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -8;
    const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 8;
    gsap.to(card, {
      rotateX: rx,
      rotateY: ry,
      transformPerspective: 900,
      duration: 0.35,
      ease: "power2.out",
    });
  };

  const handleCardLeave = (e: React.MouseEvent<HTMLAnchorElement>) => {
    gsap.to(e.currentTarget, {
      rotateX: 0,
      rotateY: 0,
      duration: 0.7,
      ease: WP_EASE.elastic,
    });
  };

  return (
    <section
      ref={sectionRef}
      aria-label="Featured Collections"
      className="max-w-7xl mx-auto px-5 sm:px-8 py-24"
    >
      <div
        data-col-head
        className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-14"
      >
        <div>
          <span className="text-[11px] font-brand-mono uppercase tracking-[0.22em] text-neutral-500">
            01 — Shop by Pillar
          </span>
          <h2 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-[#0b0b0c] mt-2">
            Signature Collections
          </h2>
        </div>
        <Link
          href="/items/all-items"
          className="font-brand-mono text-xs uppercase tracking-widest font-bold border-b-2 border-[#0b0b0c] pb-1 hover:text-[#1f4dff] hover:border-[#1f4dff] transition-colors self-start sm:self-end"
        >
          Browse Everything &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-7 items-stretch">
        {collectionCards.map((collection, index) => (
          <Link
            key={collection.id}
            data-col-card
            href={`/items/${collection.type}`}
            onMouseMove={handleCardMove}
            onMouseLeave={handleCardLeave}
            className="group relative h-[460px] rounded-[24px] overflow-hidden bg-neutral-900 border border-black/10 will-change-transform flex flex-col justify-end p-7 shadow-xl"
          >
            <img
              src={collection.imgURL}
              alt={collection.imgAlt}
              className="absolute inset-0 w-full h-full object-cover wp-img-zoom"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent" />

            <div className="relative z-10 flex items-end justify-between gap-4">
              <div>
                <span className="text-[10px] font-brand-mono uppercase tracking-[0.22em] text-[#c8ff00]">
                  0{index + 1} / {collection.type}
                </span>
                <h3 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1 leading-tight">
                  {collection.title}
                </h3>
                <p className="text-xs font-brand-mono text-white/75 mt-2 max-w-[230px]">
                  {collection.subtitle}
                </p>
              </div>
              <span className="w-11 h-11 shrink-0 rounded-full bg-[#c8ff00] text-black flex items-center justify-center text-lg font-bold transition-transform duration-300 group-hover:rotate-45">
                &nearr;
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
