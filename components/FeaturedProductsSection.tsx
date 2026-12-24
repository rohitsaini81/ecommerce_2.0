"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import type { ProductDTO } from "@/lib/types";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

export function FeaturedProductsSection({
  products,
}: {
  products: ProductDTO[];
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    registerGsap();
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      gsap.from("[data-feat-card]", {
        y: 44,
        opacity: 0,
        stagger: 0.08,
        duration: 0.85,
        ease: WP_EASE.expo,
        scrollTrigger: {
          trigger: el,
          start: "top 80%",
          once: true,
        },
      });
    }, el);

    return () => ctx.revert();
  }, []);

  if (products.length === 0) return null;

  return (
    <section
      ref={ref}
      aria-label="Best Sellers & Featured"
      className="bg-white border-t border-black/10 py-24 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
          <div>
            <span className="text-[11px] font-brand-mono uppercase tracking-[0.22em] text-neutral-500">
              02 — Curated Picks
            </span>
            <h2 className="font-display text-4xl sm:text-5xl font-black tracking-tight text-[#0b0b0c] mt-2">
              Featured Arrivals
            </h2>
          </div>
          <Link href="/items/all-items" className="wp-button">
            View All &rarr;
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.slice(0, 6).map((product) => (
            <div key={product.id} data-feat-card>
              <ProductCard product={product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
