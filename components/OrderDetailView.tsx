"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { PaymentPanel } from "./PaymentPanel";
import { useAuth } from "@/components/StoreProvider";
import type { OrderDTO } from "@/lib/types";

export function OrderDetailView({ orderId }: { orderId: string }) {
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState<OrderDTO | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fetched, setFetched] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const refreshOrder = useCallback(() => {
    fetch(`/api/orders/${orderId}`, { cache: "no-store" }).then(r => r.ok ? r.json() : null).then(data => { if (data?.order) setOrder(data.order); }).catch(() => {});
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
      <main className="max-w-4xl mx-auto px-6 py-20 text-center font-brand-mono text-neutral-500">
        Loading order...
      </main>
    );
  }

  if (!user) {
    return (
      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white rounded-2xl wp-box-shadow p-10">
          <h1 className="text-2xl font-bold font-brand-mono">Order Details</h1>
          <p className="text-neutral-600 mt-3">
            Please sign in to view this order.
          </p>
          <Link href="/login" className="wp-button mt-6">
            Sign In
          </Link>
        </div>
      </main>
    );
  }

  if (error && !order) {
    return (
      <main className="max-w-lg mx-auto px-6 py-20 text-center">
        <div className="bg-white rounded-2xl wp-box-shadow p-10">
          <h1 className="text-xl font-bold font-brand-mono text-red-700">
            {error}
          </h1>
          <Link href="/user-profile" className="wp-button mt-6">
            Back to Profile
          </Link>
        </div>
      </main>
    );
  }

  if (!order) return null;

  const canCancel = order.paymentMethod !== "razorpay" && (order.status === "confirmed" || order.status === "processing");
  const money = (amount: number) => new Intl.NumberFormat("en-IN", { style: "currency", currency: order.currency ?? "USD" }).format(amount);

  return (
    <main className="max-w-4xl mx-auto px-6 py-10 space-y-6">
      <Link
        href="/user-profile"
        className="text-sm font-brand-mono text-neutral-600 hover:text-black"
      >
        &larr; Back to Order History
      </Link>

      {order.paymentMethod === "razorpay" && <PaymentPanel orderId={order.id} onUpdate={refreshOrder} />}

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      <div className="bg-white rounded-2xl wp-box-shadow p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 pb-4">
          <div>
            <h1 className="text-2xl font-bold font-brand-mono">
              Order #{order.id}
            </h1>
            <p className="text-xs text-neutral-500 font-brand-mono mt-1">
              Placed on {new Date(order.createdAt).toLocaleString()}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className={`text-xs px-3 py-1 rounded-full uppercase font-brand-mono font-bold ${
                order.status === "cancelled"
                  ? "bg-red-100 text-red-700"
                  : order.status === "delivered"
                  ? "bg-green-100 text-green-800"
                  : "bg-blue-100 text-blue-800"
              }`}
            >
              {order.status}
            </span>
            {canCancel && (
              <button
                type="button"
                disabled={cancelling}
                onClick={handleCancel}
                className="text-xs px-3 py-1.5 rounded-md border border-red-300 text-red-700 hover:bg-red-50 font-brand-mono font-semibold cursor-pointer"
              >
                {cancelling ? "Cancelling..." : "Cancel Order"}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 text-sm">
          <div>
            <p className="text-xs uppercase tracking-wider text-neutral-500 font-brand-mono mb-1">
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
            <p className="text-xs uppercase tracking-wider text-neutral-500 font-brand-mono mb-1">
              Payment Method
            </p>
            <p className="font-bold uppercase font-brand-mono">
              {order.paymentMethod}
            </p>
          </div>
        </div>

        <div className="divide-y divide-neutral-200 border-t border-neutral-200">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="py-4 flex items-center justify-between gap-4"
            >
              <div className="flex items-center gap-4">
                <img
                  src={item.imageUrl}
                  alt={item.title}
                  className="w-16 h-16 object-cover rounded-lg"
                />
                <div>
                  <Link
                    href={`/item/${item.productId}`}
                    className="font-bold hover:underline"
                  >
                    {item.title}
                  </Link>
                  <p className="text-xs text-neutral-500 font-brand-mono">
                    Size: {item.size} &bull; Qty: {item.quantity} &times; {money(item.price)}
                  </p>
                </div>
              </div>
              <span className="font-brand-mono font-bold">
                {money(item.price * item.quantity)}
              </span>
            </div>
          ))}
        </div>

        <div className="border-t border-neutral-200 pt-4 space-y-2 text-sm font-brand-mono max-w-xs ml-auto">
          <div className="flex justify-between">
            <span className="text-neutral-600">Subtotal</span>
            <span>{money(order.subtotal)}</span>
          </div>
          {order.discountAmount > 0 && (
            <div className="flex justify-between text-green-700">
              <span>Discount ({order.couponCode})</span>
              <span>-{money(order.discountAmount)}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-neutral-600">Shipping</span>
            <span>
              {order.shippingCost === 0
                ? "Free"
                : money(order.shippingCost)}
            </span>
          </div>
          <div className="flex justify-between text-base font-bold border-t border-neutral-200 pt-2">
            <span>Total</span>
            <span>{money(order.totalAmount)}</span>
          </div>
        </div>
      </div>
    </main>
  );
}
