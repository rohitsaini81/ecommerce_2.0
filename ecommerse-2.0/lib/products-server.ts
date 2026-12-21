import { asc, desc, eq, gte, inArray, lte, and, like, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import type { ProductDTO } from "@/lib/types";

export interface ProductFilterOptions {
  category?: string;
  query?: string;
  sort?: string;
  inStockOnly?: boolean;
  minPrice?: number;
  maxPrice?: number;
  featuredOnly?: boolean;
}

export function attachRatings(rows: Array<typeof products.$inferSelect>): ProductDTO[] {
  if (rows.length === 0) return [];
  const productIds = rows.map((r) => r.id);

  const ratingRows = db
    .select({
      productId: reviews.productId,
      avgRating: sql<number>`avg(${reviews.rating})`,
      reviewCount: sql<number>`count(*)`,
    })
    .from(reviews)
    .where(inArray(reviews.productId, productIds))
    .groupBy(reviews.productId)
    .all();

  const ratingMap = new Map(
    ratingRows.map((r) => [
      r.productId,
      {
        avgRating: r.avgRating ? Number(Number(r.avgRating).toFixed(1)) : 0,
        reviewCount: Number(r.reviewCount ?? 0),
      },
    ])
  );

  return rows.map((row) => {
    const stats = ratingMap.get(row.id);
    return {
      id: row.id,
      slug: row.slug,
      title: row.title,
      category: row.category,
      price: row.price,
      description: row.description,
      imageUrl: row.imageUrl,
      sizes: row.sizes,
      stock: row.stock,
      featured: row.featured,
      avgRating: stats?.avgRating ?? 0,
      reviewCount: stats?.reviewCount ?? 0,
    };
  });
}

export function queryProducts(options: ProductFilterOptions = {}): ProductDTO[] {
  const conditions = [];

  const category = options.category
    ? decodeURIComponent(options.category).replace(/^:/, "").trim().toLowerCase()
    : "";

  if (category && category !== "all-items" && category !== "all") {
    conditions.push(eq(products.category, category));
  }

  if (options.featuredOnly) {
    conditions.push(eq(products.featured, true));
  }

  if (options.inStockOnly) {
    conditions.push(gte(products.stock, 1));
  }

  if (typeof options.minPrice === "number" && !Number.isNaN(options.minPrice)) {
    conditions.push(gte(products.price, options.minPrice));
  }

  if (typeof options.maxPrice === "number" && !Number.isNaN(options.maxPrice)) {
    conditions.push(lte(products.price, options.maxPrice));
  }

  const q = options.query?.trim();
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(products.title, pattern),
        like(products.description, pattern),
        like(products.category, pattern)
      )
    );
  }

  let orderByClause;
  switch (options.sort) {
    case "price-asc":
      orderByClause = asc(products.price);
      break;
    case "price-desc":
      orderByClause = desc(products.price);
      break;
    case "newest":
      orderByClause = desc(products.id);
      break;
    case "featured":
      orderByClause = desc(products.featured);
      break;
    default:
      orderByClause = asc(products.id);
      break;
  }

  const rows =
    conditions.length > 0
      ? db
          .select()
          .from(products)
          .where(and(...conditions))
          .orderBy(orderByClause)
          .all()
      : db.select().from(products).orderBy(orderByClause).all();

  return attachRatings(rows);
}

export function getProductByIdOrSlug(idOrSlug: string): ProductDTO | null {
  const numericId = Number(idOrSlug);
  const row =
    Number.isInteger(numericId) && numericId > 0
      ? db.select().from(products).where(eq(products.id, numericId)).limit(1).get()
      : db.select().from(products).where(eq(products.slug, idOrSlug)).limit(1).get();

  if (!row) return null;
  return attachRatings([row])[0] ?? null;
}

export function getRelatedProducts(
  productId: number,
  category: string,
  limit = 4
): ProductDTO[] {
  const sameCategory = db
    .select()
    .from(products)
    .where(and(eq(products.category, category), sql`${products.id} != ${productId}`))
    .limit(limit)
    .all();

  if (sameCategory.length >= limit) {
    return attachRatings(sameCategory);
  }

  const existingIds = [productId, ...sameCategory.map((p) => p.id)];
  const extras = db
    .select()
    .from(products)
    .where(sql`${products.id} NOT IN (${sql.join(existingIds.map((i) => sql`${i}`), sql`, `)})`)
    .limit(limit - sameCategory.length)
    .all();

  return attachRatings([...sameCategory, ...extras]);
}
