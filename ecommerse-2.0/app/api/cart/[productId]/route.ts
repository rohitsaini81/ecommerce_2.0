import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { updateCartQtySchema } from "@/lib/validation";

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

export async function PATCH(
  request: Request,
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

  const body = await request.json();
  const parsed = updateCartQtySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid quantity" },
      { status: 400 }
    );
  }

  if (parsed.data.quantity <= 0) {
    db.delete(cartItems)
      .where(
        and(
          eq(cartItems.userId, user.id),
          eq(cartItems.productId, pid),
          eq(cartItems.size, parsed.data.size)
        )
      )
      .run();
  } else {
    db.update(cartItems)
      .set({ quantity: parsed.data.quantity })
      .where(
        and(
          eq(cartItems.userId, user.id),
          eq(cartItems.productId, pid),
          eq(cartItems.size, parsed.data.size)
        )
      )
      .run();
  }

  return NextResponse.json({ items: getUserCartItems(user.id) });
}

export async function DELETE(
  request: Request,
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

  const url = new URL(request.url);
  const size = url.searchParams.get("size");

  if (size) {
    db.delete(cartItems)
      .where(
        and(
          eq(cartItems.userId, user.id),
          eq(cartItems.productId, pid),
          eq(cartItems.size, size)
        )
      )
      .run();
  } else {
    db.delete(cartItems)
      .where(and(eq(cartItems.userId, user.id), eq(cartItems.productId, pid)))
      .run();
  }

  return NextResponse.json({ items: getUserCartItems(user.id) });
}
