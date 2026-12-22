import { NextResponse } from "next/server";
import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/db";
import { orderItems, orders } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { createPendingOrder, paymentCheckoutSchema } from "@/lib/payments/service";
import { checkOrigin, paymentResponseError } from "@/lib/payments/http";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userOrders = (await db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt)));

  if (userOrders.length === 0) {
    return NextResponse.json({ orders: [] });
  }

  const orderIds = userOrders.map((o) => o.id);
  const allItems = (await db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds)));

  const itemsByOrder = new Map<number, typeof allItems>();
  for (const item of allItems) {
    const bucket = itemsByOrder.get(item.orderId) ?? [];
    bucket.push(item);
    itemsByOrder.set(item.orderId, bucket);
  }

  return NextResponse.json({
    orders: userOrders.map((order) => ({
      ...order,
      createdAt: order.createdAt.toISOString(),
      items: itemsByOrder.get(order.id) ?? [],
    })),
  });
}

export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const user = await getCurrentUser();
    if (!user) return NextResponse.json({ error: "Please sign in to place an order", code: "UNAUTHORIZED" }, { status: 401 });
    const parsed = paymentCheckoutSchema.safeParse(await request.json());
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "Invalid checkout", code: "INVALID_REQUEST" }, { status: 400 });
    const order = await createPendingOrder(user.id, parsed.data);
    return NextResponse.json({ order }, { status: 201 });
  } catch (error) { return paymentResponseError(error); }
}
