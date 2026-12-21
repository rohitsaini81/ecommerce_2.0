import { NextResponse } from "next/server";
import { desc, eq, inArray, ne, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  newsletterSubscribers,
  orderItems,
  orders,
  products,
  users,
} from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  const revenueRow = db
    .select({
      totalRevenue: sql<number>`coalesce(sum(${orders.totalAmount}), 0)`,
      orderCount: sql<number>`count(*)`,
    })
    .from(orders)
    .where(ne(orders.status, "cancelled"))
    .get();

  const productCountRow = db
    .select({ count: sql<number>`count(*)` })
    .from(products)
    .get();

  const userCountRow = db
    .select({ count: sql<number>`count(*)` })
    .from(users)
    .get();

  const subscriberCountRow = db
    .select({ count: sql<number>`count(*)` })
    .from(newsletterSubscribers)
    .get();

  const allOrders = db
    .select({
      order: orders,
      customerName: users.name,
      customerEmail: users.email,
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt))
    .all();

  const orderIds = allOrders.map((r) => r.order.id);
  const allItems =
    orderIds.length > 0
      ? db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds))
          .all()
      : [];

  const itemsByOrder = new Map<number, typeof allItems>();
  for (const item of allItems) {
    const bucket = itemsByOrder.get(item.orderId) ?? [];
    bucket.push(item);
    itemsByOrder.set(item.orderId, bucket);
  }

  const allProducts = db.select().from(products).orderBy(desc(products.id)).all();

  return NextResponse.json({
    stats: {
      totalRevenue: Number((revenueRow?.totalRevenue ?? 0).toFixed(2)),
      orderCount: Number(revenueRow?.orderCount ?? 0),
      productCount: Number(productCountRow?.count ?? 0),
      customerCount: Number(userCountRow?.count ?? 0),
      subscriberCount: Number(subscriberCountRow?.count ?? 0),
    },
    orders: allOrders.map((row) => ({
      ...row.order,
      customerName: row.customerName,
      customerEmail: row.customerEmail,
      createdAt: row.order.createdAt.toISOString(),
      items: itemsByOrder.get(row.order.id) ?? [],
    })),
    products: allProducts,
  });
}
