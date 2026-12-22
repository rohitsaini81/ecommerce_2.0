import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

export class PaymentError extends Error {
  constructor(public code: string, message: string, public status = 400) { super(message); }
}

export function gatewayConfig() {
  const key = process.env.RAZORPAY_KEY_ID;
  const secret = process.env.RAZORPAY_KEY_SECRET;
  if (!key || !secret || key !== process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
    throw new PaymentError("PAYMENT_CONFIGURATION", "Payment configuration is unavailable", 503);
  }
  return { key, secret };
}

export function validSignature(body: string | Buffer, signature: string | null, secret: string) {
  if (!signature || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  const expected = createHmac("sha256", secret).update(body).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}

export const gatewayPaymentSchema = z.object({
  id: z.string().regex(/^pay_[A-Za-z0-9]+$/),
  order_id: z.string(), amount: z.number().int().positive(), currency: z.string(),
  status: z.enum(["created", "authorized", "captured", "refunded", "failed"]),
  captured: z.boolean().optional(), method: z.string().optional(),
});
export type GatewayPayment = z.infer<typeof gatewayPaymentSchema>;
export const gatewayOrderSchema = z.object({
  id: z.string().regex(/^order_[A-Za-z0-9]+$/), amount: z.number().int(), currency: z.string(),
  status: z.string(), receipt: z.string().nullable().optional(),
});

// No automatic retries of POST: a timeout does not mean the provider rejected the order.
export async function razorpay(path: string, body?: unknown): Promise<unknown> {
  const { key, secret } = gatewayConfig();
  let response: Response;
  try {
    response = await fetch(`https://api.razorpay.com/v1/${path}`, {
      method: body === undefined ? "GET" : "POST", cache: "no-store",
      headers: { Authorization: `Basic ${Buffer.from(`${key}:${secret}`).toString("base64")}`, "Content-Type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(12000),
    });
  } catch {
    throw new PaymentError("GATEWAY_UNCERTAIN", "Payment provider unavailable. Check this order again before retrying.", 503);
  }
  if (!response.ok) {
    throw new PaymentError(response.status >= 500 ? "GATEWAY_UNCERTAIN" : "GATEWAY_REJECTED", "Payment provider could not process this request", 502);
  }
  return response.json();
}

export function assertPaymentMatches(payment: GatewayPayment, expected: { razorpayOrderId: string | null; amount: number; currency: string }) {
  if (payment.order_id !== expected.razorpayOrderId || payment.amount !== expected.amount || payment.currency !== expected.currency) {
    throw new PaymentError("PAYMENT_MISMATCH", "Payment does not match the order", 409);
  }
}

export function nextPaymentStatus(current: string, incoming: GatewayPayment["status"]) {
  if (current === "captured" || current === "refunded") return current;
  if (incoming === "refunded") return current; // Refunds require their own operational workflow.
  if (incoming === "captured") return "captured";
  if (current === "authorized") return current;
  return incoming === "created" ? current : incoming;
}
