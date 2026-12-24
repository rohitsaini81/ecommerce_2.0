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
        <main className="min-h-screen bg-[#f4f2ec] pt-24 pb-20 px-5 sm:px-8">
          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 animate-pulse">
            <div className="lg:col-span-7 aspect-[4/4.2] rounded-[30px] bg-black/8" />
            <div className="lg:col-span-5 h-[520px] rounded-[30px] bg-white border border-black/5" />
          </div>
        </main>
      }
    >
      <ItemDetailContent params={params} />
    </Suspense>
  );
}
