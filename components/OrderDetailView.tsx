"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { PaymentPanel } from "./PaymentPanel";
import { useAuth } from "@/components/StoreProvider";
import type { OrderDTO } from "@/lib/types";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  WP_EASE,
} from "@/lib/gsap";

const TIMELINE_STEPS = ["confirmed", "processing", "shipped", "delivered"];

export function OrderDetailView({ orderId }: { orderId: string }) {
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetched, setFetched] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const rootRef = useRef<HTMLElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  const refreshOrder = useCallback(() => {
    fetch(`/api/orders/${orderId}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.order) setOrder(data.order);
      })
      .catch(() => {});
  }, [orderId]);

  useEffect(() => {
    if (authLoading || !user) return;
    let active = true;
    fetch(`/api/orders/${orderId}`, { cache: "no-store" })
      .then(async (res) => {
        const data = await res.json();
        if (!active) return;
        if (!res.ok) {
          setError(data.error ?? "Order not found");
        } else {
          setOrder(data.order);
        }
      })
      .catch(() => {
        if (active) setError("Unable to load order details.");
      })
      .finally(() => {
        if (active) setFetched(true);
      });
    return () => {
      active = false;
    };
  }, [orderId, user, authLoading]);

  useEffect(() => {
    registerGsap();
    if (!order || !rootRef.current || prefersReducedMotion()) return;
    const stepIndex = Math.max(0, TIMELINE_STEPS.indexOf(order.status));
    const progress =
      order.status === "cancelled"
        ? 0
        : (stepIndex / (TIMELINE_STEPS.length - 1)) * 100;

    const ctx = gsap.context(() => {
      gsap.from("[data-ord-reveal]", {
        y: 26,
        opacity: 0,
        stagger: 0.08,
        duration: 0.75,
        ease: WP_EASE.expo,
      });

      if (lineRef.current) {
        gsap.fromTo(
          lineRef.current,
          { scaleX: 0 },
          { scaleX: progress / 100, duration: 1.1, delay: 0.25, ease: WP_EASE.expo }
        );
      }
    }, rootRef);

    return () => ctx.revert();
  }, [order]);

  const handleCancel = async () => {
    if (!order) return;
    setCancelling(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}`, { method: "PATCH" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not cancel order.");
      } else {
        setOrder(data.order);
      }
    } catch {
      setError("Network error while cancelling order.");
    } finally {
      setCancelling(false);
    }
  };

  if (authLoading || (user && !fetched)) {
    return (
      <main className="min-h-[70vh] bg-[#eef2f0] pt-32 px-6 text-center font-brand-mono text-neutral-500">
        Loading order timeline...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="min-h-[85vh] bg-[#eef2f0] flex items-center justify-center px-6 pt-20">
        <div className="max-w-md w-full bg-white rounded-[28px] wp-box-shadow p-10 text-center space-y-4">
          <h1 className="font-display text-3xl font-black">Order Details</h1>
          <p className="text-neutral-600 text-sm">
            Please sign in to view this order.
          </p>
          <Link href="/login" className="wp-button mt-2">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (error && !order) {
    return (
      <main className="min-h-[85vh] bg-[#eef2f0] flex items-center justify-center px-6 pt-20">
        <div className="max-w-md w-full bg-white rounded-[28px] wp-box-shadow p-10 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-red-700">{error}</h1>
          <Link href="/user-profile" className="wp-button mt-2">
            Back to Profile
          </Link>
        </div>
      </main>
    );
  }

  if (!order) return null;

  const canCancel =
    order.paymentMethod !== "razorpay" &&
    (order.status === "confirmed" || order.status === "processing");
  const money = (amount: number) =>
    new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: order.currency ?? "USD",
    }).format(amount);
  const currentIdx = TIMELINE_STEPS.indexOf(order.status);

  return (
    <main
      ref={rootRef}
      className="min-h-screen bg-[#eef2f0] pt-28 pb-20 px-4 sm:px-8"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <Link
          href="/user-profile"
          className="text-xs font-brand-mono uppercase tracking-widest text-neutral-600 hover:text-black inline-block"
        >
          &larr; Back to Order History
        </Link>

        {order.paymentMethod === "razorpay" && (
          <div data-ord-reveal>
            <PaymentPanel orderId={order.id} onUpdate={refreshOrder} />
          </div>
        )}

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        {/* Live Animated Timeline Card */}
        <div
          data-ord-reveal
          className="bg-white rounded-[28px] border border-black/10 wp-box-shadow p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-black/10 pb-5">
            <div>
              <span className="text-[10px] font-brand-mono uppercase tracking-[0.22em] text-emerald-700 font-bold">
                Live Receipt
              </span>
              <h1 className="font-display text-3xl sm:text-4xl font-black mt-1">
                Order #{order.id}
              </h1>
              <p className="text-xs text-neutral-500 font-brand-mono mt-1">
                Placed on {new Date(order.createdAt).toLocaleString()}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span
                className={`text-xs px-3.5 py-1.5 rounded-full uppercase font-brand-mono font-bold ${
                  order.status === "cancelled"
                    ? "bg-red-100 text-red-700"
                    : order.status === "delivered"
                    ? "bg-emerald-100 text-emerald-800"
                    : "bg-[#0b0b0c] text-[#c8ff00]"
                }`}
              >
                {order.status}
              </span>
              {canCancel && (
                <button
                  type="button"
                  disabled={cancelling}
                  onClick={handleCancel}
                  className="text-xs px-3.5 py-1.5 rounded-full border border-red-300 text-red-700 hover:bg-red-50 font-brand-mono font-semibold cursor-pointer"
                >
                  {cancelling ? "Cancelling..." : "Cancel Order"}
                </button>
              )}
            </div>
          </div>

          {order.status !== "cancelled" && (
            <div className="py-3">
              <div className="relative flex items-center justify-between">
                <div className="absolute left-0 right-0 top-3.5 h-1 bg-neutral-200 rounded-full" />
                <div
                  ref={lineRef}
                  className="absolute left-0 right-0 top-3.5 h-1 bg-emerald-600 rounded-full origin-left scale-x-0"
                />
                {TIMELINE_STEPS.map((step, idx) => {
                  const done = currentIdx >= idx;
                  return (
                    <div
                      key={step}
                      className="relative z-10 flex flex-col items-center gap-2"
                    >
                      <span
                        className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold font-brand-mono border-2 ${
                          done
                            ? "bg-emerald-600 border-emerald-600 text-white"
                            : "bg-white border-neutral-300 text-neutral-400"
                        }`}
                      >
                        {done ? "✓" : idx + 1}
                      </span>
                      <span
                        className={`text-[10px] uppercase font-brand-mono font-bold tracking-wider ${
                          done ? "text-neutral-900" : "text-neutral-400"
                        }`}
                      >
                        {step}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm pt-2 border-t border-black/10">
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-brand-mono mb-1.5">
                Shipping Address
              </p>
              <p className="font-bold">{order.shippingName || user.name}</p>
              <p className="text-neutral-600">{order.shippingAddress}</p>
              <p className="text-neutral-600">
                {order.shippingCity} {order.shippingPostal}
              </p>
              <p className="text-neutral-600">{order.shippingCountry}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-[0.2em] text-neutral-500 font-brand-mono mb-1.5">
                Payment Method
              </p>
              <p className="font-bold uppercase font-brand-mono">
                {order.paymentMethod}
              </p>
            </div>
          </div>

          <div className="divide-y divide-black/10 border-t border-black/10">
            {order.items.map((item) => (
              <div
                key={item.id}
                className="py-4 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={item.imageUrl}
                    alt={item.title}
                    className="w-16 h-16 object-cover rounded-2xl"
                  />
                  <div>
                    <Link
                      href={`/item/${item.productId}`}
                      className="font-display font-bold text-base hover:text-[#1f4dff]"
                    >
                      {item.title}
                    </Link>
                    <p className="text-xs text-neutral-500 font-brand-mono">
                      Size: {item.size} &bull; Qty: {item.quantity} &times;{" "}
                      {money(item.price)}
                    </p>
                  </div>
                </div>
                <span className="font-brand-mono font-bold">
                  {money(item.price * item.quantity)}
                </span>
              </div>
            ))}
          </div>

          <div className="border-t border-black/10 pt-4 space-y-2 text-sm font-brand-mono max-w-xs ml-auto">
            <div className="flex justify-between text-neutral-600">
              <span>Subtotal</span>
              <span>{money(order.subtotal)}</span>
            </div>
            {order.discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-bold">
                <span>Discount ({order.couponCode})</span>
                <span>-{money(order.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-neutral-600">
              <span>Shipping</span>
              <span>
                {order.shippingCost === 0 ? "Free" : money(order.shippingCost)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-black border-t border-black/15 pt-2">
              <span>Total</span>
              <span>{money(order.totalAmount)}</span>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
