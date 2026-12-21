import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { updateCartQtySchema } from "@/lib/validation";

async function getUserCartItems(userId: number) {
  return (await db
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
    .where(eq(cartItems.userId, userId)));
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
    (await db.delete(cartItems)
      .where(
        and(
          eq(cartItems.userId, user.id),
          eq(cartItems.productId, pid),
          eq(cartItems.size, parsed.data.size)
        )
      ));
  } else {
    (await db.update(cartItems)
      .set({ quantity: parsed.data.quantity })
      .where(
        and(
          eq(cartItems.userId, user.id),
          eq(cartItems.productId, pid),
          eq(cartItems.size, parsed.data.size)
        )
      ));
  }

  return NextResponse.json({ items: (await getUserCartItems(user.id)) });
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
    (await db.delete(cartItems)
      .where(
        and(
          eq(cartItems.userId, user.id),
          eq(cartItems.productId, pid),
          eq(cartItems.size, size)
        )
      ));
  } else {
    (await db.delete(cartItems)
      .where(and(eq(cartItems.userId, user.id), eq(cartItems.productId, pid))));
  }

  return NextResponse.json({ items: (await getUserCartItems(user.id)) });
}
