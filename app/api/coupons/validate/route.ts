import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { coupons } from "@/db/schema";
import { calculateOrderTotals } from "@/lib/pricing";
import { couponValidateSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = couponValidateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid promo code" },
      { status: 400 }
    );
  }

  const normalizedCode = parsed.data.code.toUpperCase();
  const coupon = (await db
    .select()
    .from(coupons)
    .where(eq(coupons.code, normalizedCode))
    .limit(1))[0];

  if (!coupon || !coupon.active) {
    return NextResponse.json(
      { error: "Promo code is invalid or expired" },
      { status: 404 }
    );
  }

  if (parsed.data.subtotal < coupon.minOrderAmount) {
    return NextResponse.json(
      {
        error: `Minimum order of $${coupon.minOrderAmount.toFixed(2)} required for ${coupon.code}`,
      },
      { status: 400 }
    );
  }

  const totals = calculateOrderTotals(parsed.data.subtotal, coupon);

  return NextResponse.json({
    coupon: {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderAmount: coupon.minOrderAmount,
    },
    totals,
  });
}
