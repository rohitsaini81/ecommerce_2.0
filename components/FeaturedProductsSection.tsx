import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import type { ProductDTO } from "@/lib/types";

export function FeaturedProductsSection({
  products,
}: {
  products: ProductDTO[];
}) {
  if (products.length === 0) return null;

  return (
    <section
      aria-label="Best Sellers & Featured"
      className="max-w-7xl mx-auto px-5 py-12"
    >
      <div className="flex items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs uppercase tracking-widest text-neutral-500 font-brand-mono">
            Curated Picks
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold font-brand-mono text-neutral-900 mt-1">
            Featured Arrivals
          </h2>
        </div>
        <Link
          href="/items/all-items"
          className="text-sm font-brand-mono font-semibold underline hover:text-blue-700"
        >
          View All &rarr;
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.slice(0, 6).map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  );
}
