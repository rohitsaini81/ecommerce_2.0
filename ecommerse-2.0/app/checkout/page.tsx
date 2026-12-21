import { Suspense } from "react";
import { CheckoutView } from "@/components/CheckoutView";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="max-w-4xl mx-auto px-6 py-20 text-center font-brand-mono text-neutral-500">
          Loading checkout...
        </main>
      }
    >
      <CheckoutView />
    </Suspense>
  );
}
