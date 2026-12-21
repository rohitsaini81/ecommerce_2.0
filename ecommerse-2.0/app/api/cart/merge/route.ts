import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { mergeCartSchema } from "@/lib/validation";

function getUserCartItems(userId: number) {
  return db
    .select({
      id: products.id,
      title: products.title,
      category: products.category,
      price: products.price,
      imageUrl: products.imageUrl,
      size: cartItems.size,
      quantity: cartItems.quantity,
    })
    .from(cartItems)
    .innerJoin(products, eq(cartItems.productId, products.id))
    .where(eq(cartItems.userId, userId))
    .all();
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = mergeCartSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid cart merge payload" },
      { status: 400 }
    );
  }

  db.transaction((tx) => {
    for (const incoming of parsed.data.items) {
      const product = tx
        .select({ id: products.id, stock: products.stock })
        .from(products)
        .where(eq(products.id, incoming.id))
        .limit(1)
        .get();

      if (!product || product.stock < 1) continue;

      const existing = tx
        .select()
        .from(cartItems)
        .where(
          and(
            eq(cartItems.userId, user.id),
            eq(cartItems.productId, incoming.id),
            eq(cartItems.size, incoming.size)
          )
        )
        .limit(1)
        .get();

      if (existing) {
        const nextQty = Math.min(product.stock, existing.quantity + incoming.quantity);
        tx.update(cartItems)
          .set({ quantity: nextQty })
          .where(eq(cartItems.id, existing.id))
          .run();
      } else {
        tx.insert(cartItems)
          .values({
            userId: user.id,
            productId: incoming.id,
            size: incoming.size,
            quantity: Math.min(product.stock, incoming.quantity),
          })
          .run();
      }
    }
  });

  return NextResponse.json({ items: getUserCartItems(user.id) });
}
