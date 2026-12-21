import { Suspense } from "react";
import { ItemsCatalog } from "@/components/ItemsCatalog";
import { queryProducts } from "@/lib/products-server";

async function CategoryProductsContent({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { category: rawCategory } = await params;
  const sp = await searchParams;

  const normalized = decodeURIComponent(rawCategory)
    .replace(/^:/, "")
    .trim()
    .toLowerCase();
  const activeCategory =
    !normalized || normalized === "all" ? "all-items" : normalized;

  const q = typeof sp.q === "string" ? sp.q : "";
  const sort = typeof sp.sort === "string" ? sp.sort : "default";
  const inStockOnly = sp.inStock === "true";
  const maxPriceStr = typeof sp.maxPrice === "string" ? sp.maxPrice : "";
  const maxPrice = maxPriceStr ? Number(maxPriceStr) : undefined;

  const products = (await queryProducts({
    category: activeCategory,
    query: q,
    sort,
    inStockOnly,
    maxPrice,
  }));

  return (
    <ItemsCatalog
      activeCategory={activeCategory}
      products={products}
      initialQuery={q}
      initialSort={sort}
      initialInStock={inStockOnly}
      initialMaxPrice={maxPriceStr}
    />
  );
}

export default function ItemsCategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ category: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  return (
    <Suspense
      fallback={
        <main className="max-w-7xl mx-auto px-6 py-16 text-center font-brand-mono text-neutral-500">
          Loading products...
        </main>
      }
    >
      <CategoryProductsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
