"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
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
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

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

  const rootRef = useRef<HTMLElement>(null);
  const shipBarRef = useRef<HTMLDivElement>(null);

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
  const shippingPct = Math.min(100, (subtotal / FREE_SHIPPING_THRESHOLD) * 100);

  useEffect(() => {
    registerGsap();
    if (!rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-cart-row]", {
        x: -28,
        opacity: 0,
        stagger: 0.06,
        duration: 0.65,
        ease: WP_EASE.expo,
      });
      gsap.from("[data-cart-summary]", {
        y: 30,
        opacity: 0,
        duration: 0.75,
        delay: 0.12,
        ease: WP_EASE.expo,
      });
    }, rootRef);
    return () => ctx.revert();
  }, []);

  useEffect(() => {
    if (!shipBarRef.current) return;
    gsap.to(shipBarRef.current, {
      scaleX: shippingPct / 100,
      duration: 0.6,
      ease: WP_EASE.expo,
    });
  }, [shippingPct]);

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

  const handleRemove = async (
    productId: number,
    size: string,
    rowId: string
  ) => {
    const rowEl = document.getElementById(rowId);
    const performRemove = async () => {
      dispatch(removeFromCart({ id: productId, size }));
      setAppliedCoupon(null);
      if (user) {
        await fetch(
          `/api/cart/${productId}?size=${encodeURIComponent(size)}`,
          { method: "DELETE" }
        ).catch(() => {});
      }
    };

    if (rowEl && !prefersReducedMotion()) {
      gsap.to(rowEl, {
        x: 60,
        opacity: 0,
        height: 0,
        paddingTop: 0,
        paddingBottom: 0,
        duration: 0.35,
        ease: "power2.in",
        onComplete: () => {
          void performRemove();
        },
      });
    } else {
      await performRemove();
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
    <main
      ref={rootRef}
      className="min-h-screen bg-[#0b0b0c] text-[#f7f5f0] pt-28 pb-20 px-4 sm:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <div className="mb-10 flex items-end justify-between border-b border-white/12 pb-6">
          <div>
            <span className="text-[10px] font-brand-mono uppercase tracking-[0.25em] text-[#c8ff00]">
              Dark Ledger
            </span>
            <h1 className="font-display text-4xl sm:text-6xl font-black mt-1">
              Your Bag
            </h1>
          </div>
          <p className="text-xs font-brand-mono uppercase tracking-widest text-white/60">
            {totalItems} Item{totalItems !== 1 ? "s" : ""}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
          <section className="lg:col-span-8 wp-glass-dark rounded-[28px] p-6 sm:p-8 min-h-[380px]">
            {subtotal > 0 && (
              <div className="mb-7 space-y-2">
                <div className="flex justify-between text-[11px] font-brand-mono uppercase tracking-wider">
                  <span className="text-white/70">
                    {freeShippingRemaining > 0
                      ? `₹${freeShippingRemaining.toFixed(2)} away from free shipping`
                      : "Free shipping unlocked"}
                  </span>
                  <span className="text-[#c8ff00]">{Math.round(shippingPct)}%</span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    ref={shipBarRef}
                    className="h-full w-full bg-[#c8ff00] origin-left scale-x-0 rounded-full"
                  />
                </div>
              </div>
            )}

            {cartItems.length === 0 ? (
              <div className="py-20 text-center space-y-4">
                <p className="font-display text-3xl font-bold text-white/85">
                  Your bag is empty
                </p>
                <p className="text-white/45 font-brand-mono text-xs">
                  Add footwear, tees, or studio bags to get started.
                </p>
                <Link href="/items/all-items" className="wp-button-acid mt-4">
                  Explore Drop &rarr;
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-white/10">
                {cartItems.map((item) => {
                  const rowId = `cart-row-${item.id}-${(item.size || "One Size").replace(/\s+/g, "-")}`;
                  return (
                    <div
                      id={rowId}
                      key={rowId}
                      data-cart-row
                      className="py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 overflow-hidden"
                    >
                      <div className="flex items-center gap-4">
                        <img
                          src={item.imageUrl}
                          alt={item.title}
                          className="w-20 h-20 object-cover rounded-2xl border border-white/10"
                        />
                        <div>
                          <p className="text-[10px] uppercase tracking-[0.18em] text-[#c8ff00] font-brand-mono">
                            {item.category} &bull; {item.size || "One Size"}
                          </p>
                          <Link
                            href={`/item/${item.id}`}
                            className="font-display text-lg font-bold text-white hover:text-[#c8ff00] transition-colors"
                          >
                            {item.title}
                          </Link>
                          <p className="text-xs text-white/55 font-brand-mono mt-0.5">
                            ₹{item.price.toFixed(2)} each
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 w-full sm:w-auto justify-between sm:justify-end">
                        <div className="inline-flex items-center border border-white/15 rounded-full bg-white/5">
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
                            className="w-9 h-9 font-bold hover:text-[#c8ff00] cursor-pointer"
                          >
                            -
                          </button>
                          <span className="w-8 text-center text-xs font-brand-mono font-bold">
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
                            className="w-9 h-9 font-bold hover:text-[#c8ff00] cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <p className="font-bold font-brand-mono min-w-[84px] text-right text-white">
                          ₹{(item.price * item.quantity).toFixed(2)}
                        </p>

                        <button
                          type="button"
                          aria-label={`Remove ${item.title}`}
                          onClick={() =>
                            handleRemove(
                              item.id,
                              item.size || "One Size",
                              rowId
                            )
                          }
                          className="w-8 h-8 rounded-full border border-white/15 hover:bg-[#ff3d00] hover:border-[#ff3d00] text-white/70 hover:text-white text-xs cursor-pointer transition-colors"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <aside
            data-cart-summary
            className="lg:col-span-4 wp-glass-dark rounded-[28px] p-6 sm:p-7 h-fit space-y-5"
          >
            <h2 className="font-display text-2xl font-bold border-b border-white/10 pb-3">
              Ledger Summary
            </h2>

            {cartItems.length > 0 && (
              <form onSubmit={handleApplyCoupon} className="space-y-2">
                <label className="text-[10px] font-brand-mono uppercase tracking-[0.2em] text-white/50">
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="WELCOME10"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    className="flex-1 h-10 px-3.5 rounded-full bg-white/8 border border-white/15 text-xs font-brand-mono uppercase text-white placeholder:text-white/35 outline-none focus:border-[#c8ff00]"
                  />
                  <button
                    type="submit"
                    className="h-10 px-4 rounded-full border border-[#c8ff00] text-[#c8ff00] text-[11px] font-bold font-brand-mono uppercase hover:bg-[#c8ff00] hover:text-black transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {couponMsg && (
                  <p className="text-xs text-[#c8ff00] font-brand-mono">{couponMsg}</p>
                )}
                {couponErr && (
                  <p className="text-xs text-red-400 font-brand-mono">{couponErr}</p>
                )}
              </form>
            )}

            <div className="space-y-2.5 text-sm font-brand-mono pt-2">
              <div className="flex justify-between text-white/75">
                <span>Subtotal ({totalItems})</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-[#c8ff00]">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-white/75">
                <span>Shipping</span>
                <span className={shippingCost === 0 ? "text-[#c8ff00]" : ""}>
                  {shippingCost === 0 ? "Free" : `₹${shippingCost.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between text-lg font-extrabold text-white pt-3 border-t border-white/12">
                <span>Total</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="button"
              disabled={cartItems.length === 0}
              onClick={goToCheckout}
              className="wp-button-acid w-full disabled:opacity-40"
            >
              {user ? "Proceed to Checkout →" : "Sign In to Checkout →"}
            </button>

            <p className="text-[11px] text-white/40 text-center font-brand-mono">
              Codes: WELCOME10 &bull; PEACE20 &bull; FREESHIP
            </p>
          </aside>
        </div>
      </div>
    </main>
  );
}
