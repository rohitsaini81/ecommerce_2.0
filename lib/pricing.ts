import type { Coupon } from "@/db/schema";

export const FREE_SHIPPING_THRESHOLD = 100;
export const STANDARD_SHIPPING_COST = 9.99;

export function calculateOrderTotals(
  subtotal: number,
  coupon: Pick<
    Coupon,
    "code" | "discountType" | "discountValue" | "minOrderAmount" | "active"
  > | null
) {
  const cleanSubtotal = Number(Math.max(0, subtotal).toFixed(2));
  let shippingCost =
    cleanSubtotal === 0 || cleanSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_COST;
  let discountAmount = 0;
  let appliedCouponCode: string | null = null;

  if (coupon && coupon.active && cleanSubtotal >= coupon.minOrderAmount) {
    appliedCouponCode = coupon.code;
    if (coupon.discountType === "percent") {
      discountAmount = Number(
        ((cleanSubtotal * coupon.discountValue) / 100).toFixed(2)
      );
    } else if (coupon.discountType === "fixed") {
      discountAmount = Number(
        Math.min(cleanSubtotal, coupon.discountValue).toFixed(2)
      );
    } else if (coupon.discountType === "shipping") {
      shippingCost = 0;
    }
  }

  const totalAmount = Number(
    Math.max(0, cleanSubtotal - discountAmount + shippingCost).toFixed(2)
  );

  return {
    subtotal: cleanSubtotal,
    shippingCost,
    discountAmount,
    couponCode: appliedCouponCode,
    totalAmount,
  };
}
