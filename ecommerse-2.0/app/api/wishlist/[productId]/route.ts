import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, wishlistItems } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { attachRatings } from "@/lib/products-server";

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ productId: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { productId } = await context.params;
  const pid = Number(productId);
  if (!Number.isInteger(pid) || pid <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  (await db.delete(wishlistItems)
    .where(
      and(eq(wishlistItems.userId, user.id), eq(wishlistItems.productId, pid))
    ));

  const rows = (await db
    .select({ product: products })
    .from(wishlistItems)
    .innerJoin(products, eq(wishlistItems.productId, products.id))
    .where(eq(wishlistItems.userId, user.id)));

  return NextResponse.json({
    items: (await attachRatings(rows.map((r) => r.product))),
  });
}
