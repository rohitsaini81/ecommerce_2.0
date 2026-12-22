import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { test } from "node:test";
import { assertPaymentMatches, nextPaymentStatus, validSignature } from "../lib/payments/gateway";

const secret = "unit-test-only-secret";
test("callback signature authenticates exactly the server order and payment ID", () => {
  const body = "order_fixture|pay_fixture";
  const signature = createHmac("sha256", secret).update(body).digest("hex");
  assert.equal(validSignature(body, signature, secret), true);
  assert.equal(validSignature("order_other|pay_fixture", signature, secret), false);
  assert.equal(validSignature(body, "invalid", secret), false);
  assert.equal(validSignature(body, null, secret), false);
});
test("webhook verification preserves the raw body bytes", () => {
  const raw = Buffer.from('{ "event": "payment.captured" }');
  const signature = createHmac("sha256", secret).update(raw).digest("hex");
  assert.equal(validSignature(raw, signature, secret), true);
  assert.equal(validSignature(JSON.stringify(JSON.parse(raw.toString())), signature, secret), false);
});
test("captured payment cannot be downgraded by delayed failed or authorized events", () => {
  for (const event of ["failed", "authorized", "created", "captured"] as const) assert.equal(nextPaymentStatus("captured", event), "captured");
  assert.equal(nextPaymentStatus("failed", "captured"), "captured");
  assert.equal(nextPaymentStatus("authorized", "failed"), "authorized");
});
test("matching requires exact amount, currency and provider order", () => {
  const payment = { id: "pay_fixture", order_id: "order_fixture", amount: 10000, currency: "INR", status: "captured" as const };
  const expected = { razorpayOrderId: "order_fixture", amount: 10000, currency: "INR" };
  assert.doesNotThrow(() => assertPaymentMatches(payment, expected));
  for (const mismatch of [{ amount: 1 }, { currency: "USD" }, { razorpayOrderId: "order_other" }]) {
    assert.throws(() => assertPaymentMatches(payment, { ...expected, ...mismatch }), /does not match/);
  }
});
