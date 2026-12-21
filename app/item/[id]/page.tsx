import { Suspense } from "react";
import { notFound } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { reviews } from "@/db/schema";
import { ProductPreview } from "@/components/ProductPreview";
import {
  getProductByIdOrSlug,
  getRelatedProducts,
} from "@/lib/products-server";

async function ItemDetailContent({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const product = (await getProductByIdOrSlug(id));

  if (!product) {
    notFound();
  }

  const productReviews = (await db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, product.id))
    .orderBy(desc(reviews.createdAt)))
    .map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    }));

  const relatedProducts = (await getRelatedProducts(product.id, product.category, 4));

  return (
    <ProductPreview
      product={product}
      initialReviews={productReviews}
      relatedProducts={relatedProducts}
    />
  );
}

export default function ItemDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="max-w-5xl mx-auto px-6 py-16 text-center font-brand-mono text-neutral-500">
          Loading product details...
        </main>
      }
    >
      <ItemDetailContent params={params} />
    </Suspense>
  );
}
