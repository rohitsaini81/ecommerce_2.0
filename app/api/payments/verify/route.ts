import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentUser } from "@/lib/auth";
import { gatewayConfig, gatewayPaymentSchema, PaymentError, razorpay, validSignature, assertPaymentMatches } from "@/lib/payments/gateway";
import { ownedPayment, reconcilePayment, reconcileOrder } from "@/lib/payments/service";
import { checkOrigin, paymentResponseError } from "@/lib/payments/http";

const schema = z.object({ orderId: z.number().int().positive(), razorpay_order_id: z.string(), razorpay_payment_id: z.string().regex(/^pay_[A-Za-z0-9]+$/), razorpay_signature: z.string() });
export async function POST(request: Request) {
  try {
    checkOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new PaymentError("UNAUTHORIZED", "Please sign in", 401);
    const parsed = schema.safeParse(await request.json());
    if (!parsed.success) throw new PaymentError("INVALID_REQUEST", "Invalid verification request");
    const data = parsed.data;
    const stored = await ownedPayment(data.orderId, user.id);
    if (!stored.razorpayOrderId || stored.razorpayOrderId !== data.razorpay_order_id || !validSignature(`${stored.razorpayOrderId}|${data.razorpay_payment_id}`, data.razorpay_signature, gatewayConfig().secret)) {
      throw new PaymentError("INVALID_SIGNATURE", "Invalid payment signature", 400);
    }
    const payment = gatewayPaymentSchema.parse(await razorpay(`payments/${data.razorpay_payment_id}`));
    if (payment.id !== data.razorpay_payment_id) throw new PaymentError("PAYMENT_MISMATCH", "Unexpected payment", 409);
    assertPaymentMatches(payment, stored);
    await reconcilePayment(payment);
    return NextResponse.json(await reconcileOrder(data.orderId, user.id));
  } catch (error) { return paymentResponseError(error); }
}
