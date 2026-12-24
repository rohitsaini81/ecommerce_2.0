import { Suspense } from "react";
import { OrderDetailView } from "@/components/OrderDetailView";

async function OrderDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <OrderDetailView orderId={id} />;
}

export default function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#eef2f0] pt-28 pb-20 px-4 sm:px-8">
          <div className="max-w-4xl mx-auto animate-pulse space-y-6">
            <div className="h-32 rounded-[28px] bg-[#0b0b0c]/15" />
            <div className="h-80 rounded-[28px] bg-white/80" />
          </div>
        </main>
      }
    >
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
