import { NextRequest, NextResponse } from "next/server";
import { queryProducts } from "@/lib/products-server";

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const category = sp.get("category") ?? undefined;
  const query = sp.get("q") ?? undefined;
  const sort = sp.get("sort") ?? undefined;
  const inStockOnly = sp.get("inStock") === "true";
  const featuredOnly = sp.get("featured") === "true";
  const minPriceRaw = sp.get("minPrice");
  const maxPriceRaw = sp.get("maxPrice");

  const minPrice = minPriceRaw !== null && minPriceRaw !== "" ? Number(minPriceRaw) : undefined;
  const maxPrice = maxPriceRaw !== null && maxPriceRaw !== "" ? Number(maxPriceRaw) : undefined;

  try {
    const rows = (await queryProducts({
      category,
      query,
      sort,
      inStockOnly,
      featuredOnly,
      minPrice,
      maxPrice,
    }));

    return NextResponse.json({ products: rows });
  } catch (error) {
    console.error("Products GET error:", error);
    return NextResponse.json(
      { error: "Failed to load products" },
      { status: 500 }
    );
  }
}
