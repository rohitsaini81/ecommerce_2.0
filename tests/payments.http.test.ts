import assert from "node:assert/strict";
import { spawn, type ChildProcess } from "node:child_process";
import { randomUUID, createHmac } from "node:crypto";
import { after, before, test } from "node:test";
import { eq } from "drizzle-orm";

const url = process.env.TEST_DATABASE_URL;
if (!url || !new URL(url).pathname.endsWith("/razorpay_test")) throw new Error("Use the dedicated razorpay_test database and run the integration suite first");
process.env.DATABASE_URL = url;
const origin = "http://127.0.0.1:3307";
const cookie = `wp_session=${randomUUID()}`;
const webhookSecret = "http-test-only-webhook";
let server: ChildProcess;
let orderId: number;
let db: typeof import("../db").db;
let sqlClient: typeof import("../db").sqlClient;
let schema: typeof import("../db/schema");
let providerId: string;
before(async () => {
  ({ db, sqlClient } = await import("../db")); schema = await import("../db/schema");
  const [user] = await db.insert(schema.users).values({ name: "HTTP Test", email: `${randomUUID()}@example.test`, passwordHash: "unused" }).returning();
  await db.insert(schema.sessions).values({ id: cookie.split("=")[1], userId: user.id, expiresAt: new Date(Date.now() + 600000) });
  const [product] = await db.insert(schema.products).values({ title: "HTTP Product", slug: randomUUID(), category: "shoes", price: 250, description: "Fixture", imageUrl: "/test", stock: 5 }).returning();
  await db.insert(schema.cartItems).values({ userId: user.id, productId: product.id });
  server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", "3307", "-H", "127.0.0.1"], {
    env: { ...process.env, DATABASE_URL: url!, APP_URL: origin, RAZORPAY_KEY_ID: "rzp_test_fixture", NEXT_PUBLIC_RAZORPAY_KEY_ID: "rzp_test_fixture", RAZORPAY_KEY_SECRET: "http-test-only-key", RAZORPAY_WEBHOOK_SECRET: webhookSecret }, stdio: "ignore",
  });
  let ready = false;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${origin}/api/auth/me`)).ok) { ready = true; break; } } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  assert.equal(ready, true, "Built application did not start");
});
after(async () => { server?.kill("SIGTERM"); await sqlClient?.end(); });
function request(path: string, body?: unknown, auth = true) {
  return fetch(origin + path, { method: body === undefined ? "GET" : "POST", headers: { Origin: origin, "Content-Type": "application/json", ...(auth ? { Cookie: cookie } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
}
test("built API enforces auth and origin, ignores browser prices, and reuses request keys", async () => {
  const body = { shippingName: "HTTP Customer", shippingAddress: "123 Fixture Road", shippingCity: "Mumbai", shippingPostal: "400001", shippingCountry: "India", idempotencyKey: randomUUID(), totalAmount: 1, userId: -1, status: "confirmed", paymentMethod: "cod" };
  assert.equal((await request("/api/orders", body, false)).status, 401);
  const rejected = await fetch(`${origin}/api/orders`, { method: "POST", headers: { Cookie: cookie, Origin: "https://untrusted.example", "Content-Type": "application/json" }, body: JSON.stringify(body) });
  assert.equal(rejected.status, 403);
  const created = await request("/api/orders", body); assert.equal(created.status, 201);
  const { order } = await created.json(); orderId = order.id;
  assert.equal(order.totalAmount, 250); assert.equal(order.currency, "INR"); assert.equal(order.status, "pending_payment");
  assert.equal((await (await request("/api/orders", body)).json()).order.id, orderId);
  assert.equal((await request(`/api/payments/${orderId}`, undefined, false)).status, 401);
  assert.equal((await (await request(`/api/payments/${orderId}`)).json()).status, "new");
  assert.equal((await (await request(`/api/orders/${orderId}`)).json()).order.items.length, 1);
});
test("invalid callback cannot confirm a payment", async () => {
  providerId = `order_${randomUUID().replaceAll("-", "")}`;
  await db.update(schema.payments).set({ razorpayOrderId: providerId, status: "pending" }).where(eq(schema.payments.orderId, orderId));
  const response = await request("/api/payments/verify", { orderId, razorpay_order_id: providerId, razorpay_payment_id: "pay_fixture", razorpay_signature: "0".repeat(64) });
  assert.equal(response.status, 400); assert.equal((await response.json()).code, "INVALID_SIGNATURE");
  assert.equal((await (await request(`/api/orders/${orderId}`)).json()).order.status, "pending_payment");
});
test("signed HTTP webhook confirms once; unsigned events and direct cancellation cannot change paid state", async () => {
  const body = JSON.stringify({ event: "payment.captured", payload: { payment: { entity: { id: `pay_${randomUUID().replaceAll("-", "")}`, order_id: providerId, amount: 25000, currency: "INR", status: "captured", captured: true, method: "upi" } } } });
  const signature = createHmac("sha256", webhookSecret).update(body).digest("hex"); const eventId = randomUUID();
  const send = (sig: string) => fetch(`${origin}/api/webhook/payment`, { method: "POST", body, headers: { "x-razorpay-event-id": eventId, "x-razorpay-signature": sig } });
  assert.equal((await send("invalid")).status, 400);
  assert.equal((await send(signature)).status, 200);
  assert.equal((await (await send(signature)).json()).duplicate, true);
  const status = await (await request(`/api/payments/${orderId}`)).json();
  assert.equal(status.status, "captured"); assert.equal(status.orderStatus, "confirmed");
  const cancel = await fetch(`${origin}/api/orders/${orderId}`, { method: "PATCH", headers: { Cookie: cookie } });
  assert.equal(cancel.status, 409);
  assert.equal((await (await request(`/api/orders/${orderId}`)).json()).order.status, "confirmed");
});
