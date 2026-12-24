"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";
import type { ProductDTO } from "@/lib/types";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

export function WishlistView() {
  const { user, loading, wishlistIds } = useAuth();
  const [items, setItems] = useState<ProductDTO[] | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const heartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/wishlist", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { items: [] }))
      .then((data) => {
        if (!active) return;
        setItems(Array.isArray(data.items) ? data.items : []);
      })
      .catch(() => {
        if (active) setItems([]);
      });
    return () => {
      active = false;
    };
  }, [user, wishlistIds]);

  useEffect(() => {
    registerGsap();
    if (prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      if (heartRef.current) {
        gsap.to(heartRef.current, {
          y: -14,
          scale: 1.06,
          duration: 2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
      if (gridRef.current && items && items.length > 0) {
        gsap.from(gridRef.current.querySelectorAll("[data-wish-card]"), {
          y: 36,
          opacity: 0,
          stagger: 0.06,
          duration: 0.75,
          ease: WP_EASE.expo,
        });
      }
    });
    return () => ctx.revert();
  }, [items]);

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#eef0f6] pt-32 px-6 text-center font-brand-mono text-neutral-500">
        Loading vault...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-[85vh] bg-[#eef0f6] flex items-center justify-center px-6 pt-20">
        <div className="max-w-md w-full bg-white rounded-[28px] wp-box-shadow p-10 text-center space-y-4">
          <div ref={heartRef} className="text-5xl text-[#ff3d00]">
            ♡
          </div>
          <h1 className="font-display text-3xl font-black">Your Vault</h1>
          <p className="text-neutral-600 text-sm font-brand-mono">
            Sign in to save favorite silhouettes and track drops.
          </p>
          <Link href="/login?next=/wishlist" className="wp-button mt-3">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#eef0f6] pt-28 pb-20 px-5 sm:px-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-black/10 pb-6">
          <div>
            <span className="text-[11px] uppercase tracking-[0.22em] text-[#1f4dff] font-brand-mono font-bold">
              Curated Vault
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-black mt-1">
              Wishlist ({items?.length ?? 0})
            </h1>
          </div>
          <Link href="/items/all-items" className="wp-button">
            Explore More &rarr;
          </Link>
        </div>

        {items === null ? (
          <p className="text-neutral-500 font-brand-mono py-12 text-center">
            Loading saved items...
          </p>
        ) : items.length === 0 ? (
          <div className="bg-white rounded-[28px] border border-dashed border-black/20 p-16 text-center space-y-4">
            <div ref={heartRef} className="text-6xl text-neutral-300">
              ♡
            </div>
            <p className="font-display text-2xl font-bold">Nothing saved yet</p>
            <p className="text-neutral-500 font-brand-mono text-xs">
              Tap the heart on any silhouette to build your rotation.
            </p>
            <Link href="/items/all-items" className="wp-button mt-2">
              Discover Products
            </Link>
          </div>
        ) : (
          <div
            ref={gridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {items.map((product) => (
              <div key={product.id} data-wish-card>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
