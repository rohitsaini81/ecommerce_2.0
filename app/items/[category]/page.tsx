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
        <main className="min-h-screen bg-[#faf9f6] pt-24 pb-20 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto animate-pulse space-y-8">
            <div className="h-16 w-64 rounded-2xl bg-black/8" />
            <div className="h-14 w-full rounded-2xl bg-black/5" />
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-[380px] rounded-3xl bg-black/6" />
              ))}
            </div>
          </div>
        </main>
      }
    >
      <CategoryProductsContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}
