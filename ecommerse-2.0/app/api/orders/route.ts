import { NextResponse } from "next/server";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import { cartItems, coupons, orderItems, orders, products } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { calculateOrderTotals } from "@/lib/pricing";
import { checkoutOrderSchema } from "@/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const userOrders = db
    .select()
    .from(orders)
    .where(eq(orders.userId, user.id))
    .orderBy(desc(orders.createdAt))
    .all();

  if (userOrders.length === 0) {
    return NextResponse.json({ orders: [] });
  }

  const orderIds = userOrders.map((o) => o.id);
  const allItems = db
    .select()
    .from(orderItems)
    .where(inArray(orderItems.orderId, orderIds))
    .all();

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
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to place an order" },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const parsed = checkoutOrderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout details" },
        { status: 400 }
      );
    }

    const checkoutData = parsed.data;

    let resolvedItems = db
      .select({
        productId: products.id,
        title: products.title,
        price: products.price,
        imageUrl: products.imageUrl,
        stock: products.stock,
        size: cartItems.size,
        quantity: cartItems.quantity,
      })
      .from(cartItems)
      .innerJoin(products, eq(cartItems.productId, products.id))
      .where(eq(cartItems.userId, user.id))
      .all();

    if (resolvedItems.length === 0 && checkoutData.items && checkoutData.items.length > 0) {
      const dbProducts = db
        .select()
        .from(products)
        .where(
          inArray(
            products.id,
            checkoutData.items.map((i) => i.id)
          )
        )
        .all();

      const productMap = new Map(dbProducts.map((p) => [p.id, p]));
      resolvedItems = checkoutData.items
        .map((item) => {
          const product = productMap.get(item.id);
          if (!product) return null;
          return {
            productId: product.id,
            title: product.title,
            price: product.price,
            imageUrl: product.imageUrl,
            stock: product.stock,
            size: item.size || "One Size",
            quantity: item.quantity,
          };
        })
        .filter((x): x is NonNullable<typeof x> => x !== null);
    }

    if (resolvedItems.length === 0) {
      return NextResponse.json({ error: "Your cart is empty" }, { status: 400 });
    }

    // Check total requested quantity per product against stock
    const qtyByProduct = new Map<number, number>();
    const titleByProduct = new Map<number, string>();
    const stockByProduct = new Map<number, number>();
    for (const item of resolvedItems) {
      qtyByProduct.set(
        item.productId,
        (qtyByProduct.get(item.productId) ?? 0) + item.quantity
      );
      titleByProduct.set(item.productId, item.title);
      stockByProduct.set(item.productId, item.stock);
    }

    for (const [productId, requestedQty] of qtyByProduct.entries()) {
      const available = stockByProduct.get(productId) ?? 0;
      if (requestedQty > available) {
        return NextResponse.json(
          {
            error: `Only ${available} unit(s) left in stock for ${titleByProduct.get(productId)}`,
          },
          { status: 409 }
        );
      }
    }

    const subtotal = resolvedItems.reduce(
      (sum, item) => sum + item.price * item.quantity,
      0
    );

    const coupon = checkoutData.couponCode
      ? db
          .select()
          .from(coupons)
          .where(eq(coupons.code, checkoutData.couponCode.toUpperCase()))
          .limit(1)
          .get() ?? null
      : null;

    const totals = calculateOrderTotals(subtotal, coupon);

    const createdOrder = db.transaction((tx) => {
      // Decrement stock safely
      for (const [productId, requestedQty] of qtyByProduct.entries()) {
        tx.update(products)
          .set({ stock: sql`${products.stock} - ${requestedQty}` })
          .where(eq(products.id, productId))
          .run();
      }

      const order = tx
        .insert(orders)
        .values({
          userId: user.id,
          status: "confirmed",
          subtotal: totals.subtotal,
          shippingCost: totals.shippingCost,
          discountAmount: totals.discountAmount,
          couponCode: totals.couponCode,
          totalAmount: totals.totalAmount,
          paymentMethod: checkoutData.paymentMethod,
          shippingName: checkoutData.shippingName,
          shippingAddress: checkoutData.shippingAddress,
          shippingCity: checkoutData.shippingCity,
          shippingPostal: checkoutData.shippingPostal,
          shippingCountry: checkoutData.shippingCountry,
        })
        .returning()
        .get();

      const insertedItems = resolvedItems.map((item) =>
        tx
          .insert(orderItems)
          .values({
            orderId: order.id,
            productId: item.productId,
            title: item.title,
            price: item.price,
            size: item.size,
            quantity: item.quantity,
            imageUrl: item.imageUrl,
          })
          .returning()
          .get()
      );

      tx.delete(cartItems).where(eq(cartItems.userId, user.id)).run();

      return {
        ...order,
        createdAt: order.createdAt.toISOString(),
        items: insertedItems,
      };
    });

    return NextResponse.json({ order: createdOrder }, { status: 201 });
  } catch (error) {
    console.error("Order POST error:", error);
    return NextResponse.json(
      { error: "Unable to complete checkout" },
      { status: 500 }
    );
  }
}
