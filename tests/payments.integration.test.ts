import assert from "node:assert/strict";
import { randomUUID, createHmac } from "node:crypto";
import { after, before, test } from "node:test";
import { eq } from "drizzle-orm";
import { migrate } from "drizzle-orm/postgres-js/migrator";

// Never load .env or use the application's database for destructive test fixtures.
const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("/razorpay_test")) throw new Error("TEST_DATABASE_URL must point to a dedicated razorpay_test database");
process.env.DATABASE_URL = url;
process.env.RAZORPAY_KEY_ID = "rzp_test_fixture";
process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID = "rzp_test_fixture";
process.env.RAZORPAY_KEY_SECRET = "test-only-secret";
process.env.RAZORPAY_WEBHOOK_SECRET = "test-only-webhook";
let db: typeof import("../db").db;
let sqlClient: typeof import("../db").sqlClient;
let service: typeof import("../lib/payments/service");
let schema: typeof import("../db/schema");
const originalFetch = global.fetch;
const gatewayOrders = new Map<string, { amount: number; currency: string; receipt: string }>();
let gatewayCalls = 0;
let ambiguous = false;
let captured: Record<string, unknown> | null = null;
before(async () => {
  ({ db, sqlClient } = await import("../db"));
  schema = await import("../db/schema");
  service = await import("../lib/payments/service");
  await migrate(db, { migrationsFolder: "drizzle" });
  global.fetch = async (input, init) => {
    const endpoint = String(input);
    assert.match(endpoint, /^https:\/\/api\.razorpay\.com\/v1\//);
    if (init?.method === "POST") {
      gatewayCalls++;
      if (ambiguous) throw new Error("Simulated timeout after sending request");
      const body = JSON.parse(String(init.body));
      const id = `order_${randomUUID().replaceAll("-", "")}`;
      gatewayOrders.set(id, body);
      return Response.json({ id, ...body, status: "created" });
    }
    return Response.json({ items: captured ? [captured] : [] });
  };
});
after(async () => { global.fetch = originalFetch; await sqlClient?.end(); });
const input = () => ({ idempotencyKey: randomUUID(), shippingName: "Test Customer", shippingAddress: "123 Test Street", shippingCity: "Mumbai", shippingPostal: "400001", shippingCountry: "India" });
async function fixture(stock = 10) {
  const [user] = await db.insert(schema.users).values({ email: `${randomUUID()}@example.test`, name: "Test", passwordHash: "unused" }).returning();
  const [product] = await db.insert(schema.products).values({ slug: randomUUID(), title: "Test item", category: "shoes", price: 125, description: "Fixture", imageUrl: "/test", stock }).returning();
  await db.insert(schema.cartItems).values({ userId: user.id, productId: product.id, quantity: 2 });
  return { user, product };
}
async function created() {
  const f = await fixture();
  const order = await service.createPendingOrder(f.user.id, input());
  const config = await service.prepareCheckout(order.id, f.user.id);
  const payment = { id: `pay_${randomUUID().replaceAll("-", "")}`, order_id: config.razorpayOrderId, amount: config.amount, currency: "INR", status: "captured" as const, method: "upi" };
  return { ...f, order, config, payment };
}
test("concurrent retries and different request keys reuse one pending order and reserve stock once", async () => {
  const { user, product } = await fixture();
  const data = input();
  const results = await Promise.all([service.createPendingOrder(user.id, data), service.createPendingOrder(user.id, data), service.createPendingOrder(user.id, input())]);
  assert.equal(new Set(results.map(o => o.id)).size, 1);
  assert.equal(results[0].totalAmount, 250);
  const [stored] = await db.select().from(schema.products).where(eq(schema.products.id, product.id));
  assert.equal(stored.stock, 8);
  const calls = gatewayCalls;
  await service.prepareCheckout(results[0].id, user.id);
  await service.prepareCheckout(results[0].id, user.id);
  assert.equal(gatewayCalls, calls + 1);
  await assert.rejects(service.ownedPayment(results[0].id, user.id + 99999), /not found/);
});
test("failed and closed checkout remain unpaid and can retry the same provider order", async () => {
  const f = await created();
  assert.equal((await service.reconcileOrder(f.order.id, f.user.id)).orderStatus, "pending_payment");
  await service.processWebhook(randomUUID(), "payment.failed", { ...f.payment, status: "failed" });
  const status = await service.reconcileOrder(f.order.id, f.user.id);
  assert.equal(status.canRetry, true);
  assert.equal(status.orderStatus, "pending_payment");
  assert.equal((await service.prepareCheckout(f.order.id, f.user.id)).razorpayOrderId, f.config.razorpayOrderId);
});
test("verified callback can confirm before webhook; duplicate and delayed events never fulfill twice", async () => {
  const f = await created();
  await service.reconcilePayment(f.payment);
  const eventId = randomUUID();
  const result = await Promise.all([service.processWebhook(eventId, "payment.captured", f.payment), service.processWebhook(eventId, "payment.captured", f.payment)]);
  assert.equal(result.filter(r => r.duplicate).length, 1);
  await service.processWebhook(randomUUID(), "payment.failed", { ...f.payment, status: "failed" });
  await service.processWebhook(randomUUID(), "payment.authorized", { ...f.payment, status: "authorized" });
  const status = await service.reconcileOrder(f.order.id, f.user.id);
  assert.equal(status.status, "captured"); assert.equal(status.orderStatus, "confirmed"); assert.equal(status.canRetry, false);
  const [product] = await db.select().from(schema.products).where(eq(schema.products.id, f.product.id));
  assert.equal(product.stock, 8);
});
test("amount mismatch rolls back event receipt so a valid retry can succeed", async () => {
  const f = await created(); const eventId = randomUUID();
  await assert.rejects(service.processWebhook(eventId, "payment.captured", { ...f.payment, amount: 1 }), /does not match/);
  assert.equal((await db.select().from(schema.paymentEvents).where(eq(schema.paymentEvents.eventId, eventId))).length, 0);
  assert.equal((await service.reconcileOrder(f.order.id, f.user.id)).status, "pending");
  assert.equal((await service.processWebhook(eventId, "payment.captured", f.payment)).duplicate, false);
});
test("expiry releases stock once; late capture requires review and cannot fulfill", async () => {
  const f = await created();
  await db.update(schema.payments).set({ reservationExpiresAt: new Date(0) }).where(eq(schema.payments.orderId, f.order.id));
  await service.expireReservations(); await service.expireReservations();
  await service.processWebhook(randomUUID(), "payment.captured", f.payment);
  const status = await service.reconcileOrder(f.order.id, f.user.id);
  assert.equal(status.orderStatus, "payment_review");
  assert.equal((await db.select().from(schema.products).where(eq(schema.products.id, f.product.id)))[0].stock, 10);
});
test("stock validation rolls back an unavailable order", async () => {
  const f = await fixture(1);
  await assert.rejects(service.createPendingOrder(f.user.id, input()), /Insufficient stock/);
  assert.equal((await db.select().from(schema.orders).where(eq(schema.orders.userId, f.user.id))).length, 0);
});
test("ambiguous provider creation is never automatically retried", async () => {
  const f = await fixture(); const order = await service.createPendingOrder(f.user.id, input());
  ambiguous = true; const calls = gatewayCalls;
  try { await assert.rejects(service.prepareCheckout(order.id, f.user.id), /provider unavailable/); }
  finally { ambiguous = false; }
  await assert.rejects(service.prepareCheckout(order.id, f.user.id), /awaiting reconciliation/);
  assert.equal(gatewayCalls, calls + 1);
});
test("server polling reconciles captured payment when both browser callback and webhook are absent", async () => {
  const f = await created(); captured = f.payment;
  try { assert.equal((await service.reconcileOrder(f.order.id, f.user.id)).status, "captured"); }
  finally { captured = null; }
});
test("webhook route rejects invalid signatures, accepts valid bytes, and deduplicates re-delivery", async () => {
  const { POST } = await import("../app/api/webhook/payment/route");
  const f = await created(); const eventId = randomUUID();
  const raw = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: f.payment } } });
  const signature = createHmac("sha256", process.env.RAZORPAY_WEBHOOK_SECRET!).update(raw).digest("hex");
  const request = (sig: string) => new Request("http://localhost/api/webhook/payment", { method: "POST", body: raw, headers: { "x-razorpay-event-id": eventId, "x-razorpay-signature": sig } });
  assert.equal((await POST(request("invalid"))).status, 400);
  assert.equal((await service.ownedPayment(f.order.id, f.user.id)).status, "pending");
  assert.equal((await POST(request(signature))).status, 200);
  assert.equal((await (await POST(request(signature))).json()).duplicate, true);
});
test("competing customers cannot reserve more stock than is available", async () => {
  const first = await fixture(2);
  const [second] = await db.insert(schema.users).values({ email: `${randomUUID()}@example.test`, name: "Second", passwordHash: "unused" }).returning();
  await db.insert(schema.cartItems).values({ userId: second.id, productId: first.product.id, quantity: 2 });
  const results = await Promise.allSettled([service.createPendingOrder(first.user.id, input()), service.createPendingOrder(second.id, input())]);
  assert.equal(results.filter(r => r.status === "fulfilled").length, 1);
  assert.equal((await db.select().from(schema.products).where(eq(schema.products.id, first.product.id)))[0].stock, 0);
});
test("later cart additions survive callback and webhook reconciliation", async () => {
  const f = await created();
  await db.insert(schema.cartItems).values({ userId: f.user.id, productId: f.product.id, quantity: 1 });
  await service.reconcilePayment(f.payment);
  await service.processWebhook(randomUUID(), "payment.captured", f.payment);
  const cart = await db.select().from(schema.cartItems).where(eq(schema.cartItems.userId, f.user.id));
  assert.equal(cart.length, 1); assert.equal(cart[0].quantity, 1);
});
