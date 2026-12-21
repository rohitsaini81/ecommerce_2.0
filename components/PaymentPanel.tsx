"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { openPayment, paymentRequest, type PaymentStatus } from "@/lib/payments/checkout-client";
import { useAuth } from "./StoreProvider";

export function PaymentPanel({ orderId, onUpdate }: { orderId: number; onUpdate: () => void }) {
  const { user } = useAuth();
  const [payment, setPayment] = useState<PaymentStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [processing, setProcessing] = useState(false);
  const locked = useRef(false);
  const refresh = useCallback(async () => {
    try {
      const next = await paymentRequest<PaymentStatus>(`/api/payments/${orderId}`);
      setPayment(next); setError(null); onUpdate();
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to check payment"); }
  }, [orderId, onUpdate]);
  useEffect(() => {
    let active = true;
    paymentRequest<PaymentStatus>(`/api/payments/${orderId}`).then(next => {
      if (active) { setPayment(next); setError(null); onUpdate(); }
    }).catch(e => { if (active) setError(e instanceof Error ? e.message : "Unable to check payment"); });
    // Bounded polling; manual refresh remains available after two minutes.
    let polls = 0;
    const interval = setInterval(() => { if (++polls >= 12) clearInterval(interval); void refresh(); }, 10000);
    return () => { active = false; clearInterval(interval); };
  }, [refresh, orderId, onUpdate]);
  async function pay() {
    if (!user || locked.current) return;
    locked.current = true; setBusy(true); setError(null);
    try {
      const result = await openPayment(orderId, user, () => setProcessing(true));
      if (result) { setPayment(result); onUpdate(); }
      else setError("Checkout closed. No payment has been confirmed. Check status before retrying.");
    } catch (e) { setError(e instanceof Error ? e.message : "Unable to complete payment"); }
    finally { locked.current = false; setBusy(false); setProcessing(false); }
  }
  return <section className="bg-white rounded-2xl wp-box-shadow p-6 space-y-3" aria-live="polite">
    <h2 className="font-brand-mono font-bold">Payment {payment ? `— ${payment.status}` : "status"}</h2>
    {payment && <p>{new Intl.NumberFormat("en-IN", { style: "currency", currency: payment.currency }).format(payment.amount / 100)}</p>}
    {payment?.status === "captured" && <p>{payment.orderStatus === "payment_review" ? "Payment received after this order closed. Support must review it for a refund; fulfillment is on hold." : "Payment received and verified. Thank you for your order."}</p>}
    {payment?.status === "creating" && <p>Order creation needs reconciliation. Check again shortly or contact support before trying another payment.</p>}
    {payment?.status === "authorized" && <p>Payment is authorized and awaiting capture. Do not pay again.</p>}
    {payment?.canRetry && <p className="text-sm text-neutral-600">Your items and delivery address are saved in this order. Complete payment before {new Date(payment.expiresAt).toLocaleTimeString()}.</p>}
    {payment?.orderStatus === "expired" && payment.status !== "captured" && <p>This checkout expired and stock was released. Start a new cart to order again.</p>}
    {error && <p className="text-sm text-red-700" role="alert">{error}</p>}
    <div className="flex gap-3">
      {payment?.canRetry && <button className="wp-button" disabled={busy} onClick={pay}>{busy ? processing ? "Verifying payment…" : "Opening checkout…" : payment.status === "failed" ? "Retry payment" : "Pay with Razorpay"}</button>}
      <button className="text-sm underline disabled:opacity-50" disabled={busy} onClick={() => void refresh()}>Check payment status</button>
    </div>
  </section>;
}
