"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ProductCard } from "@/components/ProductCard";
import { categoryLabels } from "@/lib/catalog";
import type { ProductDTO } from "@/lib/types";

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

  const displayLabel = categoryLabels[activeCategory] ?? activeCategory;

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
    <main className="max-w-7xl mx-auto px-5 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs uppercase tracking-widest text-neutral-500 font-brand-mono">
            World Peace Store
          </p>
          <h1 className="text-3xl font-bold text-neutral-900 mt-1 font-brand-mono">
            {displayLabel}
          </h1>
          <p className="text-xs text-neutral-500 font-brand-mono mt-1">
            {products.length} product{products.length !== 1 ? "s" : ""} found
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((cat) => {
            const active = activeCategory === cat;
            return (
              <Link
                key={cat}
                href={`/items/${cat}`}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors font-brand-mono border ${
                  active
                    ? "bg-black text-white border-black"
                    : "bg-white text-neutral-700 border-neutral-300 hover:border-black hover:text-black"
                }`}
              >
                {categoryLabels[cat] ?? cat}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Filter & Search Toolbar */}
      <div className="bg-neutral-50 border border-neutral-200 rounded-xl p-4 mb-8 flex flex-col lg:flex-row items-stretch lg:items-center gap-3">
        <form onSubmit={handleSearch} className="flex-1 flex gap-2">
          <input
            type="search"
            placeholder="Search products..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm focus:border-black outline-none"
          />
          <button
            type="submit"
            className="h-10 px-4 rounded-lg bg-black text-white text-xs font-semibold font-brand-mono hover:bg-neutral-800 cursor-pointer"
          >
            Search
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Sort products"
            value={sort}
            onChange={(e) => {
              setSort(e.target.value);
              pushFilters({ sort: e.target.value });
            }}
            className="h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm font-brand-mono"
          >
            <option value="default">Sort: Default</option>
            <option value="featured">Sort: Featured</option>
            <option value="newest">Sort: Newest</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
          </select>

          <select
            aria-label="Filter by max price"
            value={maxPrice}
            onChange={(e) => {
              setMaxPrice(e.target.value);
              pushFilters({ maxPrice: e.target.value });
            }}
            className="h-10 px-3 rounded-lg border border-neutral-300 bg-white text-sm font-brand-mono"
          >
            <option value="">Any Price</option>
            <option value="50">Under $50</option>
            <option value="100">Under $100</option>
            <option value="150">Under $150</option>
          </select>

          <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-brand-mono cursor-pointer select-none">
            <input
              type="checkbox"
              checked={inStock}
              onChange={(e) => {
                setInStock(e.target.checked);
                pushFilters({ inStock: e.target.checked });
              }}
              className="w-4 h-4 accent-black"
            />
            In stock only
          </label>

          {(query || sort !== "default" || inStock || maxPrice) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-brand-mono underline text-neutral-600 hover:text-black cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {products.length === 0 ? (
        <div className="border border-dashed border-neutral-300 rounded-xl p-12 text-center">
          <p className="text-neutral-600 font-brand-mono">
            No items match your filters.
          </p>
          <button type="button" onClick={clearFilters} className="wp-button mt-5">
            Clear Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </main>
  );
}
