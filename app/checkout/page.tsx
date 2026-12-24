import { Suspense } from "react";
import { CheckoutView } from "@/components/CheckoutView";

export default function CheckoutPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f3efe7] pt-28 pb-20 px-4 sm:px-8">
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-7 animate-pulse">
            <div className="lg:col-span-7 h-[480px] rounded-[28px] bg-white/80" />
            <div className="lg:col-span-5 h-[420px] rounded-[28px] bg-white/80" />
          </div>
        </main>
      }
    >
      <CheckoutView />
    </Suspense>
  );
}
