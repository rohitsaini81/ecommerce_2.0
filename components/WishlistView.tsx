"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";
import type { ProductDTO } from "@/lib/types";

export function WishlistView() {
  const { user, loading, wishlistIds } = useAuth();
  const [items, setItems] = useState<ProductDTO[] | null>(null);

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

  if (loading) {
    return (
      <main className="max-w-5xl mx-auto px-6 py-20 text-center font-brand-mono text-neutral-500">
        Loading wishlist...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white rounded-2xl wp-box-shadow p-10">
          <h1 className="text-2xl font-bold font-brand-mono">Your Wishlist</h1>
          <p className="text-neutral-600 mt-3">
            Sign in to save your favorite items and access them anytime.
          </p>
          <Link href="/login?next=/wishlist" className="wp-button mt-6">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-6 py-10">
      <div className="mb-8 flex items-end justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-widest text-neutral-500 font-brand-mono">
            Saved Favorites
          </p>
          <h1 className="text-3xl font-bold font-brand-mono mt-1">
            Wishlist ({items?.length ?? 0})
          </h1>
        </div>
        <Link
          href="/items/all-items"
          className="text-sm font-brand-mono underline hover:text-blue-700"
        >
          Browse Shop
        </Link>
      </div>

      {items === null ? (
        <p className="text-neutral-500 font-brand-mono py-12 text-center">
          Loading saved items...
        </p>
      ) : items.length === 0 ? (
        <div className="border border-dashed border-neutral-300 rounded-2xl p-14 text-center">
          <p className="text-neutral-600 font-brand-mono">
            You haven&apos;t saved any items yet.
          </p>
          <Link href="/items/all-items" className="wp-button mt-6">
            Discover Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {items.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
