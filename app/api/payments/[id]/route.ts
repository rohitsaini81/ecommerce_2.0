import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { prepareCheckout, reconcileOrder } from "@/lib/payments/service";
import { checkOrigin, paymentResponseError } from "@/lib/payments/http";
import { PaymentError } from "@/lib/payments/gateway";

type Context = { params: Promise<{ id: string }> };
async function handle(request: Request, context: Context, checkout: boolean) {
  try {
    if (checkout) checkOrigin(request);
    const user = await getCurrentUser();
    if (!user) throw new PaymentError("UNAUTHORIZED", "Please sign in", 401);
    const id = Number((await context.params).id);
    if (!Number.isSafeInteger(id) || id <= 0) throw new PaymentError("INVALID_ORDER", "Invalid order ID");
    const result = checkout ? await prepareCheckout(id, user.id) : await reconcileOrder(id, user.id);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) { return paymentResponseError(error); }
}
export const GET = (request: Request, context: Context) => handle(request, context, false);
export const POST = (request: Request, context: Context) => handle(request, context, true);
