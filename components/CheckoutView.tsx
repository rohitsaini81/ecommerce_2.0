"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { useAuth } from "@/components/StoreProvider";
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_COST } from "@/lib/pricing";
import type { AddressDTO } from "@/lib/types";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

export function CheckoutView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { user, loading, refreshAuth } = useAuth();
  const cartItems = useAppSelector((state) => state.cart.items);

  const [shippingName, setShippingName] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingPostal, setShippingPostal] = useState("");
  const [shippingCountry, setShippingCountry] = useState("India");
  const locked = useRef(false);
  const requestKey = useRef<string | null>(null);
  const [saveAddress, setSaveAddress] = useState(false);

  const [couponCode, setCouponCode] = useState(searchParams.get("coupon") ?? "");
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    shippingCost: number;
  } | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);

  const [savedAddresses, setSavedAddresses] = useState<AddressDTO[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const rootRef = useRef<HTMLElement>(null);

  const subtotal = Number(
    cartItems.reduce((sum, i) => sum + i.price * i.quantity, 0).toFixed(2)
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

  useEffect(() => {
    registerGsap();
    if (!rootRef.current || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-co-step]", {
        y: 30,
        opacity: 0,
        stagger: 0.1,
        duration: 0.75,
        ease: WP_EASE.expo,
      });
    }, rootRef);
    return () => ctx.revert();
  }, [loading, user, cartItems.length]);

  useEffect(() => {
    if (!user) return;
    let active = true;
    fetch("/api/addresses", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : { addresses: [] }))
      .then((data) => {
        if (!active) return;
        const list: AddressDTO[] = Array.isArray(data.addresses)
          ? data.addresses
          : [];
        setSavedAddresses(list);
        const def = list.find((a) => a.isDefault) ?? list[0];
        if (def) {
          setShippingName(def.fullName);
          setShippingAddress(def.street);
          setShippingCity(def.city);
          setShippingPostal(def.postalCode);
          setShippingCountry(def.country);
        } else {
          setShippingName(user.name);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [user]);

  useEffect(() => {
    const initialCode = searchParams.get("coupon");
    if (!initialCode || subtotal <= 0) return;
    fetch("/api/coupons/validate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code: initialCode, subtotal }),
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.coupon) {
          setAppliedCoupon({
            code: data.coupon.code,
            discountAmount: data.totals.discountAmount,
            shippingCost: data.totals.shippingCost,
          });
        }
      })
      .catch(() => {});
  }, [searchParams, subtotal]);

  const applyCoupon = async () => {
    setCouponErr(null);
    const code = couponCode.trim().toUpperCase();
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
  };

  const selectSavedAddress = (addr: AddressDTO) => {
    setShippingName(addr.fullName);
    setShippingAddress(addr.street);
    setShippingCity(addr.city);
    setShippingPostal(addr.postalCode);
    setShippingCountry(addr.country);
  };

  const handlePlaceOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (locked.current) return;
    setError(null);
    if (!user) {
      router.push("/login?next=/checkout");
      return;
    }
    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    locked.current = true;
    setSubmitting(true);
    try {
      requestKey.current ??=
        sessionStorage.getItem(`checkout-key-${user.id}`) || crypto.randomUUID();
      sessionStorage.setItem(`checkout-key-${user.id}`, requestKey.current);
      if (saveAddress) {
        await fetch("/api/addresses", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: "Checkout",
            fullName: shippingName,
            street: shippingAddress,
            city: shippingCity,
            postalCode: shippingPostal,
            country: shippingCountry,
            isDefault: savedAddresses.length === 0,
          }),
        }).catch(() => {});
      }

      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shippingName,
          shippingAddress,
          shippingCity,
          shippingPostal,
          shippingCountry,
          idempotencyKey: requestKey.current,
          couponCode: appliedCoupon?.code ?? "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to place order.");
        return;
      }

      sessionStorage.removeItem(`checkout-key-${user.id}`);
      requestKey.current = null;
      await refreshAuth();
      router.push(`/orders/${data.order.id}`);
    } catch {
      setError("Network error while completing checkout.");
    } finally {
      locked.current = false;
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-[70vh] bg-[#f3efe7] pt-32 px-6 text-center font-brand-mono text-neutral-500">
        Preparing checkout...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-[85vh] bg-[#f3efe7] flex items-center justify-center px-6 pt-20">
        <div className="max-w-md w-full bg-white rounded-[28px] wp-box-shadow p-10 text-center space-y-4 border border-black/10">
          <h1 className="font-display text-3xl font-black">Checkout</h1>
          <p className="text-neutral-600 text-sm">
            Please sign in to enter shipping details and complete your order.
          </p>
          <Link href="/login?next=/checkout" className="wp-button mt-2">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main className="min-h-[85vh] bg-[#f3efe7] flex items-center justify-center px-6 pt-20">
        <div className="max-w-md w-full bg-white rounded-[28px] wp-box-shadow p-10 text-center space-y-4 border border-black/10">
          <h1 className="font-display text-3xl font-black">Cart is Empty</h1>
          <p className="text-neutral-600 text-sm">
            Add some pieces before checking out.
          </p>
          <Link href="/items/all-items" className="wp-button mt-2">
            Shop Now
          </Link>
          <Link href="/user-profile" className="block text-xs font-brand-mono underline mt-2">
            Resume a pending order
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main
      ref={rootRef}
      className="min-h-screen bg-[#f3efe7] pt-28 pb-20 px-4 sm:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <div data-co-step className="mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b-2 border-[#0b0b0c] pb-6">
          <div>
            <span className="text-[11px] font-brand-mono uppercase tracking-[0.22em] text-neutral-500">
              Architectural Checkout
            </span>
            <h1 className="font-display text-4xl sm:text-5xl font-black mt-1">
              Complete Your Order
            </h1>
          </div>
          <div className="flex items-center gap-3 text-[11px] font-brand-mono uppercase tracking-wider">
            <span className="px-3 py-1 rounded-full bg-[#0b0b0c] text-[#c8ff00] font-bold">
              01 Shipping
            </span>
            <span className="text-neutral-400">→</span>
            <span className="px-3 py-1 rounded-full bg-white border border-black/15 font-bold">
              02 Razorpay
            </span>
          </div>
        </div>

        <form
          onSubmit={handlePlaceOrder}
          className="grid grid-cols-1 lg:grid-cols-12 gap-7"
        >
          <section className="lg:col-span-7 space-y-6">
            <div
              data-co-step
              className="bg-white rounded-[28px] border border-black/10 p-6 sm:p-8 wp-box-shadow space-y-6"
            >
              <div className="flex items-center justify-between border-b border-black/10 pb-4">
                <h2 className="font-display text-2xl font-bold">
                  01 — Delivery Address
                </h2>
                <span className="text-[10px] font-brand-mono uppercase tracking-widest text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-full font-bold">
                  Secure
                </span>
              </div>

              {error && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                  {error}
                </div>
              )}

              {savedAddresses.length > 0 && (
                <div>
                  <p className="text-[10px] uppercase tracking-[0.2em] font-brand-mono text-neutral-500 mb-2">
                    Saved Addresses
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {savedAddresses.map((addr) => (
                      <button
                        key={addr.id}
                        type="button"
                        onClick={() => selectSavedAddress(addr)}
                        className="px-4 py-2.5 rounded-xl border border-black/15 hover:border-[#0b0b0c] hover:bg-[#f7f5f0] text-left text-xs cursor-pointer transition-colors"
                      >
                        <p className="font-bold font-brand-mono uppercase">{addr.label}</p>
                        <p className="text-neutral-600">{addr.street}</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] uppercase tracking-widest font-semibold font-brand-mono text-neutral-500 mb-1.5">
                    Recipient Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingName}
                    onChange={(e) => setShippingName(e.target.value)}
                    className="w-full h-11 px-4 border border-black/15 rounded-xl text-sm bg-[#faf9f6] focus:border-black focus:bg-white outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] uppercase tracking-widest font-semibold font-brand-mono text-neutral-500 mb-1.5">
                    Street Address
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingAddress}
                    onChange={(e) => setShippingAddress(e.target.value)}
                    className="w-full h-11 px-4 border border-black/15 rounded-xl text-sm bg-[#faf9f6] focus:border-black focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold font-brand-mono text-neutral-500 mb-1.5">
                    City
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingCity}
                    onChange={(e) => setShippingCity(e.target.value)}
                    className="w-full h-11 px-4 border border-black/15 rounded-xl text-sm bg-[#faf9f6] focus:border-black focus:bg-white outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold font-brand-mono text-neutral-500 mb-1.5">
                    Postal Code
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingPostal}
                    onChange={(e) => setShippingPostal(e.target.value)}
                    className="w-full h-11 px-4 border border-black/15 rounded-xl text-sm bg-[#faf9f6] focus:border-black focus:bg-white outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[10px] uppercase tracking-widest font-semibold font-brand-mono text-neutral-500 mb-1.5">
                    Country
                  </label>
                  <input
                    type="text"
                    required
                    value={shippingCountry}
                    onChange={(e) => setShippingCountry(e.target.value)}
                    className="w-full h-11 px-4 border border-black/15 rounded-xl text-sm bg-[#faf9f6] focus:border-black focus:bg-white outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-xs font-brand-mono cursor-pointer">
                <input
                  type="checkbox"
                  checked={saveAddress}
                  onChange={(e) => setSaveAddress(e.target.checked)}
                  className="w-4 h-4 accent-[#0b0b0c]"
                />
                Save this address to my profile
              </label>
            </div>

            <div
              data-co-step
              className="bg-[#0b0b0c] text-white rounded-[28px] p-6 sm:p-8 flex items-start gap-4"
            >
              <span className="w-10 h-10 rounded-full bg-[#c8ff00] text-[#0b0b0c] flex items-center justify-center font-black font-brand-mono shrink-0">
                02
              </span>
              <div className="text-sm leading-relaxed">
                <p className="font-display font-bold text-lg text-white">
                  Razorpay Verified Payment
                </p>
                <p className="text-white/65 text-xs font-brand-mono mt-1">
                  Pay securely with Razorpay. Available payment methods appear in
                  checkout. Your order is confirmed only after the server verifies
                  payment.
                </p>
              </div>
            </div>
          </section>

          <aside
            data-co-step
            className="lg:col-span-5 bg-white rounded-[28px] border border-black/10 wp-box-shadow p-6 sm:p-8 h-fit space-y-5 lg:sticky lg:top-24"
          >
            <h2 className="font-display text-2xl font-bold border-b border-black/10 pb-3">
              03 — Order Summary
            </h2>

            <div className="divide-y divide-black/5 max-h-64 overflow-y-auto pr-1">
              {cartItems.map((item) => (
                <div
                  key={`${item.id}-${item.size}`}
                  className="py-3 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-12 h-12 object-cover rounded-xl bg-neutral-100"
                    />
                    <div className="min-w-0">
                      <p className="font-bold truncate">{item.title}</p>
                      <p className="text-neutral-500 font-brand-mono">
                        {item.size} &times; {item.quantity}
                      </p>
                    </div>
                  </div>
                  <span className="font-brand-mono font-bold shrink-0">
                    ₹{(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Promo code"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                className="flex-1 h-10 px-3.5 rounded-full border border-black/15 text-xs font-brand-mono uppercase bg-[#faf9f6]"
              />
              <button
                type="button"
                onClick={applyCoupon}
                className="h-10 px-4 rounded-full border border-black text-[11px] font-bold font-brand-mono uppercase hover:bg-black hover:text-[#c8ff00] transition-colors cursor-pointer"
              >
                Apply
              </button>
            </div>
            {couponErr && (
              <p className="text-xs text-red-600 font-brand-mono">{couponErr}</p>
            )}

            <div className="space-y-2.5 text-sm font-brand-mono pt-3 border-t border-black/10">
              <div className="flex justify-between text-neutral-600">
                <span>Subtotal</span>
                <span>₹{subtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-bold">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span>-₹{discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-neutral-600">
                <span>Shipping</span>
                <span className={shippingCost === 0 ? "text-emerald-700 font-bold" : ""}>
                  {shippingCost === 0 ? "Free" : `₹${shippingCost.toFixed(2)}`}
                </span>
              </div>
              <div className="flex justify-between font-black text-lg pt-3 border-t border-black/15">
                <span>Total</span>
                <span>₹{grandTotal.toFixed(2)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-14 rounded-full bg-[#0b0b0c] hover:bg-[#c8ff00] hover:text-[#0b0b0c] disabled:bg-neutral-300 text-[#c8ff00] font-extrabold font-brand-mono text-xs uppercase tracking-widest cursor-pointer transition-colors"
            >
              {submitting
                ? "Preparing order…"
                : `Review and pay (₹${grandTotal.toFixed(2)})`}
            </button>
            <p className="text-[11px] text-neutral-500 text-center font-brand-mono">
              The final amount is calculated securely when your order is created.
            </p>
          </aside>
        </form>
      </div>
    </main>
  );
}
