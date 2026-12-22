"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { clearCart } from "@/store/cartSlice";
import { useAuth } from "@/components/StoreProvider";
import { FREE_SHIPPING_THRESHOLD, STANDARD_SHIPPING_COST } from "@/lib/pricing";
import type { AddressDTO } from "@/lib/types";

export function CheckoutView() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const { user, loading } = useAuth();
  const cartItems = useAppSelector((state) => state.cart.items);

  const [shippingName, setShippingName] = useState("");
  const [shippingAddress, setShippingAddress] = useState("");
  const [shippingCity, setShippingCity] = useState("");
  const [shippingPostal, setShippingPostal] = useState("");
  const [shippingCountry, setShippingCountry] = useState("United States");
  const [paymentMethod, setPaymentMethod] = useState<"card" | "cod" | "paypal">("card");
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
    setError(null);
    if (!user) {
      router.push("/login?next=/checkout");
      return;
    }
    if (cartItems.length === 0) {
      setError("Your cart is empty.");
      return;
    }

    setSubmitting(true);
    try {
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
          paymentMethod,
          couponCode: appliedCoupon?.code ?? "",
          items: cartItems.map((i) => ({
            id: i.id,
            size: i.size || "One Size",
            quantity: i.quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Unable to place order.");
        return;
      }

      dispatch(clearCart());
      router.push(`/orders/${data.order.id}?confirmed=1`);
    } catch {
      setError("Network error while completing checkout.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="max-w-4xl mx-auto px-6 py-20 text-center font-brand-mono text-neutral-500">
        Loading checkout...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white rounded-2xl wp-box-shadow p-10">
          <h1 className="text-2xl font-bold font-brand-mono">Checkout</h1>
          <p className="text-neutral-600 mt-3">
            Please sign in to enter shipping details and complete your order.
          </p>
          <Link href="/login?next=/checkout" className="wp-button mt-6">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (cartItems.length === 0) {
    return (
      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white rounded-2xl wp-box-shadow p-10">
          <h1 className="text-2xl font-bold font-brand-mono">Cart is Empty</h1>
          <p className="text-neutral-600 mt-3">
            Add some pieces before checking out.
          </p>
          <Link href="/items/all-items" className="wp-button mt-6">
            Shop Now
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-[calc(100vh-180px)] bg-neutral-100 py-10 px-4 sm:px-6">
      <form
        onSubmit={handlePlaceOrder}
        className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6"
      >
        <section className="lg:col-span-2 bg-white rounded-2xl wp-box-shadow p-6 sm:p-8 space-y-6">
          <div className="border-b border-neutral-200 pb-4">
            <h1 className="text-2xl font-bold font-brand-mono">Checkout</h1>
            <p className="text-sm text-neutral-500 mt-1">
              Enter shipping and payment details to confirm your order.
            </p>
          </div>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
              {error}
            </div>
          )}

          {savedAddresses.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wider font-brand-mono text-neutral-500 mb-2">
                Saved Addresses
              </p>
              <div className="flex flex-wrap gap-2">
                {savedAddresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => selectSavedAddress(addr)}
                    className="px-3 py-2 rounded-lg border border-neutral-300 hover:border-black text-left text-xs cursor-pointer"
                  >
                    <p className="font-bold">{addr.label}</p>
                    <p className="text-neutral-600">{addr.street}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                Recipient Full Name
              </label>
              <input
                type="text"
                required
                value={shippingName}
                onChange={(e) => setShippingName(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                Street Address
              </label>
              <input
                type="text"
                required
                value={shippingAddress}
                onChange={(e) => setShippingAddress(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                City
              </label>
              <input
                type="text"
                required
                value={shippingCity}
                onChange={(e) => setShippingCity(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                Postal Code
              </label>
              <input
                type="text"
                required
                value={shippingPostal}
                onChange={(e) => setShippingPostal(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                Country
              </label>
              <input
                type="text"
                required
                value={shippingCountry}
                onChange={(e) => setShippingCountry(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-brand-mono cursor-pointer">
            <input
              type="checkbox"
              checked={saveAddress}
              onChange={(e) => setSaveAddress(e.target.checked)}
              className="w-4 h-4 accent-black"
            />
            Save this address to my profile
          </label>

          <div className="border-t border-neutral-200 pt-5">
            <p className="text-xs uppercase tracking-wider font-brand-mono text-neutral-500 mb-3">
              Payment Method (Demo Checkout)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: "card", label: "Credit / Debit Card" },
                { id: "paypal", label: "PayPal" },
                { id: "cod", label: "Cash on Delivery" },
              ].map((option) => (
                <button
                  key={option.id}
                  type="button"
                  onClick={() =>
                    setPaymentMethod(option.id as "card" | "cod" | "paypal")
                  }
                  className={`p-3 rounded-lg border text-sm font-semibold font-brand-mono cursor-pointer ${
                    paymentMethod === option.id
                      ? "border-black bg-black text-white"
                      : "border-neutral-300 bg-white text-neutral-700 hover:border-black"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </section>

        <aside className="bg-white rounded-2xl wp-box-shadow p-6 h-fit space-y-4">
          <h2 className="text-xl font-bold font-brand-mono border-b border-neutral-200 pb-3">
            Order Summary
          </h2>

          <div className="divide-y divide-neutral-100 max-h-60 overflow-y-auto">
            {cartItems.map((item) => (
              <div
                key={`${item.id}-${item.size}`}
                className="py-2.5 flex items-center justify-between gap-2 text-xs"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-10 h-10 object-cover rounded"
                  />
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{item.title}</p>
                    <p className="text-neutral-500">
                      {item.size} &times; {item.quantity}
                    </p>
                  </div>
                </div>
                <span className="font-brand-mono font-semibold shrink-0">
                  ${(item.price * item.quantity).toFixed(2)}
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
              className="flex-1 h-9 px-3 rounded-md border border-neutral-300 text-xs font-brand-mono uppercase"
            />
            <button
              type="button"
              onClick={applyCoupon}
              className="h-9 px-3 rounded-md border border-black text-xs font-bold font-brand-mono hover:bg-black hover:text-white cursor-pointer"
            >
              Apply
            </button>
          </div>
          {couponErr && (
            <p className="text-xs text-red-600 font-brand-mono">{couponErr}</p>
          )}

          <div className="space-y-2 text-sm font-brand-mono pt-2 border-t border-neutral-200">
            <div className="flex justify-between">
              <span className="text-neutral-600">Subtotal</span>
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
            <div className="flex justify-between font-bold text-base pt-2 border-t border-neutral-200">
              <span>Total</span>
              <span>${grandTotal.toFixed(2)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-12 rounded-lg bg-[#4CAF50] hover:bg-[#43a047] disabled:bg-neutral-300 text-white font-bold font-brand-mono cursor-pointer"
          >
            {submitting
              ? "Placing Order..."
              : `Place Order ($${grandTotal.toFixed(2)})`}
          </button>
          <p className="text-[11px] text-neutral-500 text-center">
            No real payment is charged in this demo store.
          </p>
        </aside>
      </form>
    </main>
  );
}
