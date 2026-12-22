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
        <main className="max-w-4xl mx-auto px-6 py-20 text-center font-brand-mono text-neutral-500">
          Loading order details...
        </main>
      }
    >
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
