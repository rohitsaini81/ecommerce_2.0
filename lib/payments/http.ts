import { NextResponse } from "next/server";
import { unstable_rethrow } from "next/navigation";
import { PaymentError } from "./gateway";

export function checkOrigin(request: Request) {
  const expected = process.env.APP_URL || new URL(request.url).origin;
  if (request.headers.get("origin") !== new URL(expected).origin) {
    throw new PaymentError("INVALID_ORIGIN", "Request origin is not allowed", 403);
  }
}
export function paymentResponseError(error: unknown) {
  unstable_rethrow(error);
  if (error instanceof PaymentError) {
    return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
  }
  if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON", code: "INVALID_REQUEST" }, { status: 400 });
  console.error("Payment processing error", { type: error instanceof Error ? error.name : "Unknown" });
  return NextResponse.json({ error: "Unable to process payment. Check order status before retrying.", code: "PAYMENT_ERROR" }, { status: 500 });
}
