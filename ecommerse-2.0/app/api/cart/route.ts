import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { addToCartSchema } from "@/lib/validation";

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

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return NextResponse.json({ items: getUserCartItems(user.id) });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const parsed = addToCartSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid cart item" },
        { status: 400 }
      );
    }

    const { productId, size, quantity } = parsed.data;
    const product = db
      .select({ id: products.id, stock: products.stock })
      .from(products)
      .where(eq(products.id, productId))
      .limit(1)
      .get();

    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }

    if (product.stock < 1) {
      return NextResponse.json({ error: "Product is out of stock" }, { status: 400 });
    }

    const existing = db
      .select()
      .from(cartItems)
      .where(
        and(
          eq(cartItems.userId, user.id),
          eq(cartItems.productId, productId),
          eq(cartItems.size, size)
        )
      )
      .limit(1)
      .get();

    if (existing) {
      const nextQty = Math.min(product.stock, existing.quantity + quantity);
      db.update(cartItems)
        .set({ quantity: nextQty })
        .where(eq(cartItems.id, existing.id))
        .run();
    } else {
      db.insert(cartItems)
        .values({
          userId: user.id,
          productId,
          size,
          quantity: Math.min(product.stock, quantity),
        })
        .run();
    }

    return NextResponse.json({ items: getUserCartItems(user.id) });
  } catch (error) {
    console.error("Cart POST error:", error);
    return NextResponse.json(
      { error: "Unable to update cart" },
      { status: 500 }
    );
  }
}

export async function DELETE() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  db.delete(cartItems)
    .where(and(eq(cartItems.userId, user.id)))
    .run();

  return NextResponse.json({ items: [] });
}
