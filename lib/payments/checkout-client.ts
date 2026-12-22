"use client";

export type PaymentStatus = { orderId: number; orderStatus: string; status: string; amount: number; currency: string; canRetry: boolean; expiresAt: string };
type Callback = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type CheckoutOptions = {
  key: string; order_id: string; amount: number; currency: string; name: string;
  prefill: { name: string; email: string }; handler: (response: Callback) => void;
  modal: { ondismiss: () => void }; retry: { enabled: boolean };
};
declare global { interface Window { Razorpay?: new (options: CheckoutOptions) => { open(): void; on(event: "payment.failed", callback: () => void): void }; } }
let loading: Promise<void> | undefined;
function loadCheckout() {
  if (window.Razorpay) return Promise.resolve();
  if (!loading) loading = new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    const timeout = window.setTimeout(() => { script.remove(); loading = undefined; reject(new Error("Payment checkout timed out. Please retry.")); }, 15000);
    script.onload = () => { clearTimeout(timeout); resolve(); };
    script.onerror = () => { clearTimeout(timeout); script.remove(); loading = undefined; reject(new Error("Unable to load Razorpay Checkout. Please retry.")); };
    document.head.appendChild(script);
  });
  return loading;
}
export async function paymentRequest<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, { method: body === undefined ? "GET" : "POST", cache: "no-store", headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? "Payment request failed. Check your order status.");
  return data;
}
export async function openPayment(orderId: number, user: { name: string; email: string }, processing: () => void): Promise<PaymentStatus | null> {
  await loadCheckout();
  const config = await paymentRequest<{ key: string; razorpayOrderId: string; amount: number; currency: string }>(`/api/payments/${orderId}`, {});
  if (!window.Razorpay || config.key !== process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) throw new Error("Checkout configuration changed. Please reload or contact support.");
  return new Promise((resolve, reject) => {
    let verifying = false;
    const checkout = new window.Razorpay!({
      key: config.key, order_id: config.razorpayOrderId, amount: config.amount, currency: config.currency,
      name: "World Peace", prefill: user, retry: { enabled: false },
      handler: response => {
        verifying = true;
        processing();
        paymentRequest<PaymentStatus>("/api/payments/verify", { orderId, ...response }).then(resolve, reject);
      },
      modal: { ondismiss: () => { if (!verifying) resolve(null); } },
    });
    checkout.on("payment.failed", () => { if (!verifying) reject(new Error("Payment failed. Check status and retry from this order.")); });
    checkout.open();
  });
}
