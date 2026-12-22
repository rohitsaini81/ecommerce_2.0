import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const order =
    user.role === "admin"
      ? (await db.select().from(orders).where(eq(orders.id, orderId)).limit(1))[0]
      : (await db
          .select()
          .from(orders)
          .where(and(eq(orders.id, orderId), eq(orders.userId, user.id)))
          .limit(1))[0];

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const items = (await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id)));

  return NextResponse.json({
    order: { ...order, createdAt: order.createdAt.toISOString(), items },
  });
}

export async function PATCH(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const order = (await db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.userId, user.id)))
    .limit(1))[0];

  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.paymentMethod === "razorpay") {
    return NextResponse.json({ error: "Contact support to cancel a paid order and arrange a refund. Pending checkouts expire automatically." }, { status: 409 });
  }

  if (order.status !== "confirmed" && order.status !== "processing") {
    return NextResponse.json(
      { error: `Cannot cancel an order with status "${order.status}"` },
      { status: 400 }
    );
  }

  const updatedOrder = (await db.transaction(async (tx) => {
    const [locked] = await tx.select().from(orders).where(eq(orders.id, order.id)).for("update");
    if (locked.status === "cancelled") return { ...locked, items: await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)) };
    const items = (await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id)));

    for (const item of items) {
      (await tx.update(products)
        .set({ stock: sql`${products.stock} + ${item.quantity}` })
        .where(eq(products.id, item.productId)));
    }

    const updated = (await tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(eq(orders.id, order.id))
      .returning())[0];

    return { ...updated, createdAt: updated.createdAt.toISOString(), items };
  }));

  return NextResponse.json({ order: updatedOrder });
}
