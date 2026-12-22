import { NextResponse } from "next/server";
import { and, eq, inArray, ne, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { orderStatusSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const { id } = await context.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) {
    return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = orderStatusSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const updated = (await db
    .update(orders)
    .set({ status: parsed.data.status, updatedAt: new Date() })
    .where(and(eq(orders.id, orderId), or(
      ne(orders.paymentMethod, "razorpay"),
      and(inArray(orders.status, ["confirmed", "processing", "shipped", "delivered"]),
        parsed.data.status === "cancelled" ? sql`false` : sql`true`)
    )))
    .returning())[0];

  if (!updated) {
    return NextResponse.json({ error: "Order not found or transition requires payment verification/refund review" }, { status: 409 });
  }

  return NextResponse.json({
    order: { ...updated, createdAt: updated.createdAt.toISOString() },
  });
}
