// Run with node --env-file=.env --import tsx scripts/reconcile-payments.ts
import { and, eq, inArray, isNotNull } from "drizzle-orm";
import { db, sqlClient } from "../db";
import { payments } from "../db/schema";
import { expireReservations, reconcileOrder } from "../lib/payments/service";
import { gatewayOrderSchema, razorpay } from "../lib/payments/gateway";

async function main() {
  const [orderArg, providerId] = process.argv.slice(2);
  if (orderArg || providerId) {
    const orderId = Number(orderArg);
    if (!Number.isSafeInteger(orderId) || orderId < 1 || !/^order_[A-Za-z0-9]+$/.test(providerId ?? "")) throw new Error("Usage: reconcile-payments.ts [internal-order-id razorpay-order-id]");
    // Operator supplies the provider ID found by receipt wp_<id> in the dashboard.
    // Validate it with Razorpay before binding an ambiguously created order.
    const remote = gatewayOrderSchema.parse(await razorpay(`orders/${providerId}`));
    await db.transaction(async tx => {
      const [payment] = await tx.select().from(payments).where(eq(payments.orderId, orderId)).for("update");
      if (!payment || payment.status !== "creating" || payment.razorpayOrderId || remote.id !== providerId || remote.receipt !== `wp_${orderId}` || remote.amount !== payment.amount || remote.currency !== payment.currency) throw new Error("Provider order does not match an unresolved local order");
      await tx.update(payments).set({ razorpayOrderId: providerId, status: "pending", updatedAt: new Date() }).where(eq(payments.id, payment.id));
    });
  }
  // Includes expired orders: late captures must still be surfaced for refund review.
  const pending = await db.select().from(payments).where(and(isNotNull(payments.razorpayOrderId), inArray(payments.status, ["pending", "authorized", "failed"])));
  let failures = 0;
  for (const payment of pending) {
    try { await reconcileOrder(payment.orderId, payment.userId); }
    catch { failures++; console.error("Payment reconciliation failed", { orderId: payment.orderId }); }
  }
  await expireReservations();
  if (failures) process.exitCode = 1;
  console.log("Payment reconciliation finished", { checked: pending.length, failures });
}
main().catch(() => { console.error("Payment reconciliation could not complete; inspect configuration and supplied order IDs."); process.exitCode = 1; }).finally(() => sqlClient.end());
