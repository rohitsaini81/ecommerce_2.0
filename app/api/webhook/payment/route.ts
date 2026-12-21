import { NextResponse } from "next/server";
import { z } from "zod";
import { gatewayPaymentSchema, PaymentError, validSignature } from "@/lib/payments/gateway";
import { processWebhook } from "@/lib/payments/service";
import { paymentResponseError } from "@/lib/payments/http";

const envelope = z.object({ event: z.string().max(100), payload: z.object({ payment: z.object({ entity: z.unknown() }).optional() }) });
const statuses: Record<string, string> = { "payment.captured": "captured", "order.paid": "captured", "payment.authorized": "authorized", "payment.failed": "failed" };
export async function POST(request: Request) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    if (!secret) throw new PaymentError("WEBHOOK_CONFIGURATION", "Webhook unavailable", 503);
    const raw = Buffer.from(await request.arrayBuffer());
    if (raw.length > 1024 * 1024) throw new PaymentError("PAYLOAD_TOO_LARGE", "Webhook too large", 413);
    if (!validSignature(raw, request.headers.get("x-razorpay-signature"), secret)) throw new PaymentError("INVALID_SIGNATURE", "Invalid webhook signature", 400);
    const eventId = request.headers.get("x-razorpay-event-id");
    if (!eventId || eventId.length > 200) throw new PaymentError("INVALID_EVENT", "Missing or invalid event ID");
    const parsed = envelope.safeParse(JSON.parse(raw.toString("utf8")));
    if (!parsed.success) throw new PaymentError("INVALID_EVENT", "Invalid webhook event");
    const event = parsed.data;
    const expectedStatus = statuses[event.event];
    const payment = expectedStatus ? gatewayPaymentSchema.safeParse(event.payload.payment?.entity) : null;
    if (payment && (!payment.success || payment.data.status !== expectedStatus)) throw new PaymentError("INVALID_EVENT", "Unexpected payment event payload");
    const result = await processWebhook(eventId, event.event, payment?.success ? payment.data : undefined);
    return NextResponse.json({ received: true, ...result });
  } catch (error) {
    console.error("Razorpay webhook failed", { code: error instanceof PaymentError ? error.code : "PROCESSING_ERROR" });
    return paymentResponseError(error);
  }
}
