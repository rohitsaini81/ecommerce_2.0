import { NextResponse } from "next/server";
import { desc, eq, inArray, sql } from "drizzle-orm";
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

  const revenueRows = (await db
    .select({
      currency: orders.currency,
      totalRevenue: sql<number>`coalesce(sum(${orders.totalAmount}), 0)`,
      orderCount: sql<number>`count(*)`,
    })
    .from(orders)
    .where(inArray(orders.status, ["confirmed", "processing", "shipped", "delivered"]))
    .groupBy(orders.currency));

  const productCountRow = (await db
    .select({ count: sql<number>`count(*)` })
    .from(products))[0];

  const userCountRow = (await db
    .select({ count: sql<number>`count(*)` })
    .from(users))[0];

  const subscriberCountRow = (await db
    .select({ count: sql<number>`count(*)` })
    .from(newsletterSubscribers))[0];

  const allOrders = (await db
    .select({
      order: orders,
      customerName: users.name,
      customerEmail: users.email,
    })
    .from(orders)
    .innerJoin(users, eq(orders.userId, users.id))
    .orderBy(desc(orders.createdAt)));

  const orderIds = allOrders.map((r) => r.order.id);
  const allItems =
    orderIds.length > 0
      ? (await db
          .select()
          .from(orderItems)
          .where(inArray(orderItems.orderId, orderIds)))
      : [];

  const itemsByOrder = new Map<number, typeof allItems>();
  for (const item of allItems) {
    const bucket = itemsByOrder.get(item.orderId) ?? [];
    bucket.push(item);
    itemsByOrder.set(item.orderId, bucket);
  }

  const allProducts = (await db.select().from(products).orderBy(desc(products.id)));

  return NextResponse.json({
    stats: {
      revenueByCurrency: revenueRows.map(row => ({ currency: row.currency, amount: Number(row.totalRevenue) })),
      orderCount: revenueRows.reduce((sum, row) => sum + Number(row.orderCount), 0),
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
