"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  decreaseQty,
  increaseQty,
  removeFromCart,
} from "@/store/cartSlice";
import { useAuth } from "@/components/StoreProvider";
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_COST } from "@/lib/pricing";

export function CartView() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user } = useAuth();
  const cartItems = useAppSelector((state) => state.cart.items);

  const [couponInput, setCouponInput] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    shippingCost: number;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState<string | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);

  const totalItems = cartItems.reduce((sum, item) => sum + item.quantity, 0);
  const subtotal = Number(
    cartItems
      .reduce((sum, item) => sum + item.quantity * item.price, 0)
      .toFixed(2)
  );
  const defaultShipping =
    subtotal === 0 || subtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : STANDARD_SHIPPING_COST;
  const discountAmount = appliedCoupon?.discountAmount ?? 0;
  const shippingCost = appliedCoupon ? appliedCoupon.shippingCost : defaultShipping;
  const grandTotal = Number(
    Math.max(0, subtotal - discountAmount + shippingCost).toFixed(2)
  );
  const freeShippingRemaining = Math.max(0, FREE_SHIPPING_THRESHOLD - subtotal);

  const handleIncrease = async (
    productId: number,
    size: string,
    currentQty: number
  ) => {
    dispatch(increaseQty({ id: productId, size }));
    setAppliedCoupon(null);
    if (user) {
      await fetch(`/api/cart/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ size, quantity: currentQty + 1 }),
      }).catch(() => {});
    }
  };

  const handleDecrease = async (
    productId: number,
    size: string,
    currentQty: number
  ) => {
    dispatch(decreaseQty({ id: productId, size }));
    setAppliedCoupon(null);
    if (user) {
      await fetch(`/api/cart/${productId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ size, quantity: Math.max(0, currentQty - 1) }),
      }).catch(() => {});
    }
  };

  const handleRemove = async (productId: number, size: string) => {
    dispatch(removeFromCart({ id: productId, size }));
    setAppliedCoupon(null);
    if (user) {
      await fetch(
        `/api/cart/${productId}?size=${encodeURIComponent(size)}`,
        { method: "DELETE" }
      ).catch(() => {});
    }
  };

  const handleApplyCoupon = async (e: FormEvent) => {
    e.preventDefault();
    setCouponErr(null);
    setCouponMsg(null);
    const code = couponInput.trim().toUpperCase();
    if (!code) return;

    const res = await fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, subtotal }),
    });
    const data = await res.json();
    if (!res.ok) {
      setAppliedCoupon(null);
      setCouponErr(data.error ?? "Invalid promo code");
      return;
    }

    setAppliedCoupon({
      code: data.coupon.code,
      discountAmount: data.totals.discountAmount,
      shippingCost: data.totals.shippingCost,
    });
    setCouponMsg(`Applied ${data.coupon.code}!`);
  };

  const goToCheckout = () => {
    if (!user) {
      router.push("/login?next=/checkout");
      return;
    }
    const qs = appliedCoupon
      ? `?coupon=${encodeURIComponent(appliedCoupon.code)}`
      : "";
    router.push(`/checkout${qs}`);
  };

  return (
    <main className="min-h-[calc(100vh-180px)] bg-neutral-100 py-10 px-4 sm:px-6">
      <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 bg-white rounded-2xl wp-box-shadow p-6 min-h-[380px]">
          <div className="flex items-center justify-between border-b-2 border-neutral-900 pb-4 mb-4">
            <h1 className="text-xl font-bold font-brand-mono">Shopping Cart</h1>
            <p className="text-sm font-brand-mono text-neutral-600">
              {totalItems} Item{totalItems !== 1 ? "s" : ""}
            </p>
          </div>

          {subtotal > 0 && freeShippingRemaining > 0 && (
            <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-xs font-brand-mono">
              Add <strong>${freeShippingRemaining.toFixed(2)}</strong> more for
              free standard shipping (or use code <strong>FREESHIP</strong>).
            </div>
          )}

          {cartItems.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-neutral-600 font-brand-mono">
                Your cart is empty.
              </p>
              <Link href="/items/all-items" className="wp-button mt-6">
                Browse Shop
              </Link>
            </div>
          ) : (
            <div className="divide-y divide-neutral-200">
              {cartItems.map((item) => (
                <div
                  key={`${item.id}-${item.size || "One Size"}`}
                  className="py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-4">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-20 h-20 object-cover rounded-lg bg-neutral-100"
                    />
                    <div>
                      <p className="text-xs uppercase tracking-wider text-neutral-500 font-brand-mono">
                        {item.category} &bull; Size: {item.size || "One Size"}
                      </p>
                      <Link
                        href={`/item/${item.id}`}
                        className="font-bold text-neutral-900 hover:underline"
                      >
                        {item.title}
                      </Link>
                      <p className="text-sm text-neutral-600 font-brand-mono mt-0.5">
                        ${item.price.toFixed(2)} each
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                    <div className="inline-flex items-center border border-neutral-300 rounded-md">
                      <button
                        type="button"
                        aria-label="Decrease quantity"
                        onClick={() =>
                          handleDecrease(
                            item.id,
                            item.size || "One Size",
                            item.quantity
                          )
                        }
                        className="w-8 h-8 font-bold hover:bg-neutral-100 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="w-8 text-center text-sm font-brand-mono font-semibold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label="Increase quantity"
                        onClick={() =>
                          handleIncrease(
                            item.id,
                            item.size || "One Size",
                            item.quantity
                          )
                        }
                        className="w-8 h-8 font-bold hover:bg-neutral-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <p className="font-bold font-brand-mono min-w-[72px] text-right">
                      ${(item.price * item.quantity).toFixed(2)}
                    </p>

                    <button
                      type="button"
                      aria-label={`Remove ${item.title}`}
                      onClick={() =>
                        handleRemove(item.id, item.size || "One Size")
                      }
                      className="w-8 h-8 rounded-md bg-neutral-100 hover:bg-red-100 hover:text-red-700 font-bold text-sm cursor-pointer"
                    >
                      x
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <aside className="bg-white rounded-2xl wp-box-shadow p-6 h-fit space-y-4">
          <div className="border-b-2 border-neutral-900 pb-4 text-center">
            <h2 className="text-xl font-bold font-brand-mono">Summary</h2>
          </div>

          {cartItems.length > 0 && (
            <form onSubmit={handleApplyCoupon} className="space-y-2">
              <label className="text-xs font-brand-mono uppercase tracking-wider text-neutral-500">
                Promo Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  placeholder="WELCOME10"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  className="flex-1 h-9 px-3 rounded-md border border-neutral-300 text-xs font-brand-mono uppercase"
                />
                <button
                  type="submit"
                  className="h-9 px-3 rounded-md border border-black text-xs font-bold font-brand-mono hover:bg-black hover:text-white cursor-pointer"
                >
                  Apply
                </button>
              </div>
              {couponMsg && (
                <p className="text-xs text-green-700 font-brand-mono">{couponMsg}</p>
              )}
              {couponErr && (
                <p className="text-xs text-red-600 font-brand-mono">{couponErr}</p>
              )}
            </form>
          )}

          <div className="space-y-2.5 text-sm font-brand-mono pt-1">
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal ({totalItems})</span>
              <span>${subtotal.toFixed(2)}</span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-green-700">
                <span>Discount ({appliedCoupon?.code})</span>
                <span>-${discountAmount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-neutral-600">Shipping</span>
              <span className={shippingCost === 0 ? "text-green-700" : ""}>
                {shippingCost === 0 ? "Free" : `$${shippingCost.toFixed(2)}`}
              </span>
            </div>
            <hr className="border-neutral-200 my-2" />
            <div className="flex justify-between text-base font-bold">
              <span>Total</span>
              <span>${grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="button"
            disabled={cartItems.length === 0}
            onClick={goToCheckout}
            className="w-full h-12 rounded-lg bg-[#4CAF50] hover:bg-[#43a047] disabled:bg-neutral-300 text-white font-semibold font-brand-mono transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {user ? "Proceed to Checkout" : "Sign In to Checkout"}
          </button>

          <p className="text-[11px] text-neutral-500 text-center font-brand-mono">
            Try codes: <strong>WELCOME10</strong>, <strong>PEACE20</strong>,{" "}
            <strong>FREESHIP</strong>
          </p>
        </aside>
      </div>
    </main>
  );
}
