"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { categoryLabels } from "@/lib/catalog";
import type { ProductDTO } from "@/lib/types";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

interface ItemsCatalogProps {
  activeCategory: string;
  products: ProductDTO[];
  initialQuery?: string;
  initialSort?: string;
  initialInStock?: boolean;
  initialMaxPrice?: string;
}

const CATEGORY_TABS = ["all-items", "shoes", "t-shirts", "pant-shirts", "bags"];

export function ItemsCatalog({
  activeCategory,
  products,
  initialQuery = "",
  initialSort = "default",
  initialInStock = false,
  initialMaxPrice = "",
}: ItemsCatalogProps) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [sort, setSort] = useState(initialSort);
  const [inStock, setInStock] = useState(initialInStock);
  const [maxPrice, setMaxPrice] = useState(initialMaxPrice);

  const pageRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  const displayLabel = categoryLabels[activeCategory] ?? activeCategory;

  // ScrambleText title + animated count whenever category/products change
  useEffect(() => {
    registerGsap();
    if (prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      if (titleRef.current) {
        gsap.to(titleRef.current, {
          duration: 0.7,
          scrambleText: {
            text: displayLabel.toUpperCase(),
            chars: "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789",
            speed: 0.6,
          },
        });
      }

      if (countRef.current) {
        gsap.fromTo(
          countRef.current,
          { scale: 1.4, opacity: 0 },
          { scale: 1, opacity: 1, duration: 0.45, ease: WP_EASE.elastic }
        );
      }

      if (gridRef.current) {
        const cards = gridRef.current.querySelectorAll("[data-grid-item]");
        gsap.fromTo(
          cards,
          { y: 36, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            stagger: 0.045,
            duration: 0.65,
            ease: WP_EASE.expo,
            clearProps: "transform",
          }
        );
      }
    }, pageRef);

    return () => ctx.revert();
  }, [displayLabel, products]);

  const pushFilters = (overrides?: {
    q?: string;
    sort?: string;
    inStock?: boolean;
    maxPrice?: string;
    category?: string;
  }) => {
    const nextCat = overrides?.category ?? activeCategory;
    const nextQ = overrides?.q ?? query;
    const nextSort = overrides?.sort ?? sort;
    const nextInStock = overrides?.inStock ?? inStock;
    const nextMaxPrice = overrides?.maxPrice ?? maxPrice;

    const params = new URLSearchParams();
    if (nextQ.trim()) params.set("q", nextQ.trim());
    if (nextSort && nextSort !== "default") params.set("sort", nextSort);
    if (nextInStock) params.set("inStock", "true");
    if (nextMaxPrice.trim()) params.set("maxPrice", nextMaxPrice.trim());

    const qs = params.toString();
    router.push(`/items/${nextCat}${qs ? `?${qs}` : ""}`);
  };

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    pushFilters();
  };

  const clearFilters = () => {
    setQuery("");
    setSort("default");
    setInStock(false);
    setMaxPrice("");
    router.push(`/items/${activeCategory}`);
  };

  return (
    <main
      ref={pageRef}
      className="min-h-screen bg-[#faf9f6] pt-24 pb-20 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto">
        {/* Swiss Editorial Header */}
        <div className="border-b-2 border-[#0b0b0c] pb-8 mb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div>
            <span className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.25em] text-neutral-500 font-brand-mono">
              <span className="w-2 h-2 bg-[#1f4dff] rounded-full" />
              Swiss Catalog Index
            </span>
            <h1
              ref={titleRef}
              className="font-display font-black uppercase text-[clamp(2.8rem,7vw,5.5rem)] leading-[0.9] text-[#0b0b0c] mt-2"
            >
              {displayLabel.toUpperCase()}
            </h1>
          </div>

          <div className="flex flex-col items-start lg:items-end gap-3">
            <div className="font-brand-mono text-xs uppercase tracking-widest text-neutral-500 flex items-center gap-2">
              <span
                ref={countRef}
                className="inline-flex items-center justify-center min-w-[32px] h-7 px-2 rounded-full bg-[#0b0b0c] text-[#c8ff00] font-bold"
              >
                {products.length}
              </span>
              Item{products.length !== 1 ? "s" : ""} Indexed
            </div>

            <div className="flex flex-wrap gap-2">
              {CATEGORY_TABS.map((cat) => {
                const active = activeCategory === cat;
                return (
                  <Link
                    key={cat}
                    href={`/items/${cat}`}
                    className={`px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider transition-all font-brand-mono border ${
                      active
                        ? "bg-[#0b0b0c] text-[#c8ff00] border-[#0b0b0c] scale-[1.03]"
                        : "bg-white text-neutral-700 border-black/15 hover:border-black hover:text-black"
                    }`}
                  >
                    {categoryLabels[cat] ?? cat}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Sticky Frosted Filter Bar */}
        <div className="sticky top-[74px] z-30 wp-glass rounded-2xl p-3.5 mb-10 flex flex-col lg:flex-row items-stretch lg:items-center gap-3 shadow-sm">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <input
              type="search"
              placeholder="Search silhouettes, materials, categories..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="flex-1 h-10 px-4 rounded-xl border border-black/10 bg-white text-sm font-brand-mono focus:border-[#0b0b0c] outline-none"
            />
            <button
              type="submit"
              className="h-10 px-5 rounded-xl bg-[#0b0b0c] text-white text-[11px] font-extrabold font-brand-mono uppercase tracking-wider hover:bg-[#1f4dff] transition-colors cursor-pointer"
            >
              Filter
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => {
                setSort(e.target.value);
                pushFilters({ sort: e.target.value });
              }}
              className="h-10 px-3 rounded-xl border border-black/10 bg-white text-xs font-brand-mono font-semibold"
            >
              <option value="default">Sort: Default</option>
              <option value="featured">Sort: Featured</option>
              <option value="newest">Sort: Newest</option>
              <option value="price-asc">Price: Low → High</option>
              <option value="price-desc">Price: High → Low</option>
            </select>

            <select
              aria-label="Filter by max price"
              value={maxPrice}
              onChange={(e) => {
                setMaxPrice(e.target.value);
                pushFilters({ maxPrice: e.target.value });
              }}
              className="h-10 px-3 rounded-xl border border-black/10 bg-white text-xs font-brand-mono font-semibold"
            >
              <option value="">Any Price</option>
              <option value="50">Under ₹50</option>
              <option value="100">Under ₹100</option>
              <option value="150">Under ₹150</option>
            </select>

            <label className="inline-flex items-center gap-2 px-3 h-10 rounded-xl bg-white border border-black/10 text-xs font-brand-mono font-semibold cursor-pointer select-none">
              <input
                type="checkbox"
                checked={inStock}
                onChange={(e) => {
                  setInStock(e.target.checked);
                  pushFilters({ inStock: e.target.checked });
                }}
                className="w-3.5 h-3.5 accent-[#1f4dff]"
              />
              In stock
            </label>

            {(query || sort !== "default" || inStock || maxPrice) && (
              <button
                type="button"
                onClick={clearFilters}
                className="h-10 px-3 text-xs font-brand-mono font-bold uppercase underline text-[#ff3d00] cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {products.length === 0 ? (
          <div className="border-2 border-dashed border-black/20 rounded-3xl p-16 text-center bg-white">
            <p className="font-display text-2xl font-bold text-neutral-900">
              No matches found
            </p>
            <p className="text-neutral-500 font-brand-mono text-xs mt-2">
              Try loosening your search terms or clearing active filters.
            </p>
            <button type="button" onClick={clearFilters} className="wp-button mt-6">
              Clear Filters
            </button>
          </div>
        ) : (
          <div
            ref={gridRef}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6"
          >
            {products.map((product) => (
              <div key={product.id} data-grid-item>
                <ProductCard product={product} />
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
