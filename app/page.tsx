import { Suspense } from "react";
import { cacheLife } from "next/cache";
import { HeroHome } from "@/components/HeroHome";
import { CollectionsSection } from "@/components/CollectionsSection";
import { FeaturedProductsSection } from "@/components/FeaturedProductsSection";
import { queryProducts } from "@/lib/products-server";

async function getFeaturedProducts() {
  "use cache";
  cacheLife("minutes");
  return (await queryProducts({ featuredOnly: true }));
}

async function FeaturedSlot() {
  const featured = await getFeaturedProducts();
  return <FeaturedProductsSection products={featured} />;
}

export default function HomePage() {
  return (
    <main id="main">
      <HeroHome />
      <CollectionsSection />
      <Suspense fallback={null}>
        <FeaturedSlot />
      </Suspense>
    </main>
  );
}
