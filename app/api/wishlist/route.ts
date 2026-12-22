import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { products, wishlistItems } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { attachRatings } from "@/lib/products-server";

async function getUserWishlist(userId: number) {
  const rows = (await db
    .select({ product: products })
    .from(wishlistItems)
    .innerJoin(products, eq(wishlistItems.productId, products.id))
    .where(eq(wishlistItems.userId, userId)));

  return (await attachRatings(rows.map((r) => r.product)));
}

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ items: [] }, { status: 200 });
  }
  return NextResponse.json({ items: (await getUserWishlist(user.id)) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to save items to your wishlist" },
      { status: 401 }
    );
  }

  const body = await request.json();
  const productId = Number(body?.productId);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  const exists = (await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1))[0];
  if (!exists) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  (await db.insert(wishlistItems)
    .values({ userId: user.id, productId })
    .onConflictDoNothing());

  return NextResponse.json({ items: (await getUserWishlist(user.id)) });
}
