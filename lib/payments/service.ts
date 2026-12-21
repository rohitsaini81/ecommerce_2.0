import { and, eq, inArray, isNotNull, lte, sql } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { cartItems, coupons, orderItems, orders, payments, paymentEvents, products, users } from "@/db/schema";
import { checkoutOrderSchema } from "@/lib/validation";
import { calculateOrderTotals } from "@/lib/pricing";
import { assertPaymentMatches, gatewayConfig, gatewayOrderSchema, gatewayPaymentSchema, nextPaymentStatus, PaymentError, razorpay, type GatewayPayment } from "./gateway";

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
export const paymentCheckoutSchema = checkoutOrderSchema.omit({ paymentMethod: true, items: true }).extend({ idempotencyKey: z.string().uuid() });
type Checkout = z.infer<typeof paymentCheckoutSchema>;

async function expireLocked(tx: Tx, payment: typeof payments.$inferSelect) {
  if (payment.reservationExpiresAt > new Date() || !payment.activeUserId) return;
  const [order] = await tx.select().from(orders).where(eq(orders.id, payment.orderId)).for("update");
  if (order.status === "pending_payment") {
    const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id)).orderBy(orderItems.productId);
    for (const item of items) {
      await tx.update(products).set({ stock: sql`${products.stock} + ${item.quantity}` }).where(eq(products.id, item.productId));
    }
    await tx.update(orders).set({ status: "expired", updatedAt: new Date() }).where(eq(orders.id, order.id));
  }
  await tx.update(payments).set({ activeUserId: null, updatedAt: new Date() }).where(eq(payments.id, payment.id));
}

export async function expireReservations() {
  const stale = await db.select({ id: payments.id }).from(payments).where(and(isNotNull(payments.activeUserId), lte(payments.reservationExpiresAt, new Date())));
  for (const row of stale) {
    await db.transaction(async tx => {
      const [payment] = await tx.select().from(payments).where(eq(payments.id, row.id)).for("update");
      await expireLocked(tx, payment);
    });
  }
}

export async function createPendingOrder(userId: number, input: Checkout) {
  gatewayConfig(); // Fail before reserving inventory when configuration is missing.
  return db.transaction(async tx => {
    await tx.select({ id: users.id }).from(users).where(eq(users.id, userId)).for("update");
    const key = `${userId}:${input.idempotencyKey}`;
    const [previous] = await tx.select().from(orders).where(eq(orders.checkoutKey, key));
    if (previous) return previous;
    const [active] = await tx.select().from(payments).where(eq(payments.activeUserId, userId)).for("update");
    if (active) {
      await expireLocked(tx, active);
      if (active.reservationExpiresAt > new Date()) {
        return (await tx.select().from(orders).where(eq(orders.id, active.orderId)))[0];
      }
    }
    const cart = await tx.select().from(cartItems).where(eq(cartItems.userId, userId)).orderBy(cartItems.productId).for("update");
    if (!cart.length || cart.length > 50) throw new PaymentError("INVALID_CART", "Cart must contain between 1 and 50 items");
    const catalog = await tx.select().from(products).where(inArray(products.id, cart.map(i => i.productId))).orderBy(products.id).for("update");
    const quantities = new Map<number, number>();
    const resolved = cart.map(item => {
      const product = catalog.find(p => p.id === item.productId);
      if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 99 || !product.sizes.split(",").map(s => s.trim()).includes(item.size)) {
        throw new PaymentError("INVALID_CART", "An item or size in your cart is no longer available", 409);
      }
      quantities.set(product.id, (quantities.get(product.id) ?? 0) + item.quantity);
      return { ...item, product };
    });
    for (const product of catalog) {
      const qty = quantities.get(product.id)!;
      if (qty > product.stock) throw new PaymentError("OUT_OF_STOCK", `Insufficient stock for ${product.title}`, 409);
      await tx.update(products).set({ stock: sql`${products.stock} - ${qty}` }).where(eq(products.id, product.id));
    }
    const [coupon] = input.couponCode ? await tx.select().from(coupons).where(eq(coupons.code, input.couponCode.toUpperCase())) : [];
    const subtotal = resolved.reduce((sum, item) => sum + Math.round(item.product.price * 100) * item.quantity, 0) / 100;
    const totals = calculateOrderTotals(subtotal, coupon ?? null);
    if (input.couponCode && !totals.couponCode) throw new PaymentError("INVALID_COUPON", "Coupon is no longer eligible", 409);
    const amount = Math.round(totals.totalAmount * 100);
    if (!Number.isSafeInteger(amount) || amount < 100 || amount > 2147483647) throw new PaymentError("INVALID_AMOUNT", "Order amount is outside supported limits");
    const [order] = await tx.insert(orders).values({
      ...totals, userId, checkoutKey: key, status: "pending_payment", currency: "INR", paymentMethod: "razorpay",
      shippingName: input.shippingName, shippingAddress: input.shippingAddress, shippingCity: input.shippingCity,
      shippingPostal: input.shippingPostal, shippingCountry: input.shippingCountry,
    }).returning();
    await tx.insert(orderItems).values(resolved.map(({ product, ...item }) => ({
      orderId: order.id, productId: product.id, title: product.title, price: product.price,
      imageUrl: product.imageUrl, size: item.size, quantity: item.quantity,
    })));
    await tx.insert(payments).values({ orderId: order.id, userId, activeUserId: userId, amount, currency: "INR", reservationExpiresAt: new Date(Date.now() + 30 * 60 * 1000) });
    // Move the snapshot into the pending order. Later cart additions remain untouched.
    await tx.delete(cartItems).where(inArray(cartItems.id, cart.map(i => i.id)));
    return order;
  });
}

export async function ownedPayment(orderId: number, userId: number) {
  const [payment] = await db.select().from(payments).where(and(eq(payments.orderId, orderId), eq(payments.userId, userId)));
  if (!payment) throw new PaymentError("NOT_FOUND", "Payment order not found", 404);
  return payment;
}

export async function prepareCheckout(orderId: number, userId: number) {
  let payment = await ownedPayment(orderId, userId);
  await db.transaction(async tx => {
    const [locked] = await tx.select().from(payments).where(eq(payments.id, payment.id)).for("update");
    await expireLocked(tx, locked);
  });
  payment = await ownedPayment(orderId, userId);
  if (!payment.activeUserId || payment.status === "captured") throw new PaymentError("CHECKOUT_CLOSED", "This order is no longer eligible for payment. Check its status.", 409);
  if (!payment.razorpayOrderId) {
    const [claim] = await db.update(payments).set({ status: "creating", updatedAt: new Date() })
      .where(and(eq(payments.id, payment.id), inArray(payments.status, ["new", "creation_failed"]))).returning();
    if (!claim) throw new PaymentError("CREATION_PENDING", "Order creation is awaiting reconciliation. Please check again or contact support.", 409);
    try {
      const gatewayOrder = gatewayOrderSchema.parse(await razorpay("orders", {
        amount: payment.amount, currency: payment.currency, receipt: `wp_${orderId}`, partial_payment: false,
        notes: { internal_order_id: String(orderId) },
      }));
      if (gatewayOrder.amount !== payment.amount || gatewayOrder.currency !== payment.currency || gatewayOrder.receipt !== `wp_${orderId}`) throw new Error("Gateway order mismatch");
      [payment] = await db.update(payments).set({ razorpayOrderId: gatewayOrder.id, status: "pending", updatedAt: new Date() }).where(eq(payments.id, payment.id)).returning();
    } catch (error) {
      // Ambiguous responses remain 'creating'. Never issue another chargeable order blindly.
      if (error instanceof PaymentError && error.code === "GATEWAY_REJECTED") {
        await db.update(payments).set({ status: "creation_failed", updatedAt: new Date() }).where(eq(payments.id, payment.id));
      }
      throw error;
    }
  }
  return { orderId, razorpayOrderId: payment.razorpayOrderId!, amount: payment.amount, currency: payment.currency, key: gatewayConfig().key };
}

async function applyPayment(tx: Tx, payment: GatewayPayment) {
  const [stored] = await tx.select().from(payments).where(eq(payments.razorpayOrderId, payment.order_id)).for("update");
  if (!stored) throw new PaymentError("UNKNOWN_ORDER", "Payment order is not yet available", 503);
  assertPaymentMatches(payment, stored);
  const next = nextPaymentStatus(stored.status, payment.status);
  if (next === stored.status) return stored.orderId;
  const [order] = await tx.select().from(orders).where(eq(orders.id, stored.orderId)).for("update");
  if (next === "captured") {
    // An expired reservation must never trigger fulfillment, even if a late payment is captured.
    await tx.update(orders).set({ status: order.status === "pending_payment" ? "confirmed" : "payment_review", updatedAt: new Date() }).where(eq(orders.id, order.id));
  }
  await tx.update(payments).set({
    status: next, razorpayPaymentId: payment.id, method: payment.method ?? null,
    ...(next === "captured" ? { activeUserId: null } : {}), updatedAt: new Date(),
  }).where(eq(payments.id, stored.id));
  return stored.orderId;
}

export async function reconcilePayment(payment: GatewayPayment) {
  return db.transaction(tx => applyPayment(tx, payment));
}

export async function reconcileOrder(orderId: number, userId: number) {
  const payment = await ownedPayment(orderId, userId);
  if (payment.razorpayOrderId && payment.status !== "captured") {
    const result = z.object({ items: z.array(gatewayPaymentSchema) }).parse(await razorpay(`orders/${payment.razorpayOrderId}/payments`));
    // Captured wins over an older failed attempt, independent of provider ordering.
    const latest = result.items.find(p => p.status === "captured") ?? result.items.find(p => p.status === "authorized") ?? result.items[0];
    if (latest) await reconcilePayment(latest);
  }
  return db.transaction(async tx => {
    const [current] = await tx.select().from(payments).where(eq(payments.id, payment.id)).for("update");
    await expireLocked(tx, current);
    const [order] = await tx.select().from(orders).where(eq(orders.id, orderId));
    const [updated] = await tx.select().from(payments).where(eq(payments.id, payment.id));
    return { orderId, orderStatus: order.status, status: updated.status, amount: updated.amount, currency: updated.currency,
      method: updated.method, canRetry: !!updated.activeUserId && ["new", "pending", "failed", "creation_failed"].includes(updated.status),
      expiresAt: updated.reservationExpiresAt.toISOString() };
  });
}

export async function processWebhook(eventId: string, eventType: string, payment?: GatewayPayment) {
  return db.transaction(async tx => {
    const inserted = await tx.insert(paymentEvents).values({ eventId, eventType }).onConflictDoNothing().returning();
    if (!inserted.length) return { duplicate: true };
    if (payment) {
      const orderId = await applyPayment(tx, payment);
      await tx.update(paymentEvents).set({ orderId }).where(eq(paymentEvents.eventId, eventId));
    }
    return { duplicate: false };
  });
}
