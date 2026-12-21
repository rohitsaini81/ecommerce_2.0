import Link from "next/link";
import { HeroHome } from "@/components/HeroHome";

export default function AboutPage() {
  return (
    <main id="main">
      <HeroHome />
      <section className="max-w-4xl mx-auto px-6 py-12 text-center space-y-4">
        <h2 className="font-brand-mono text-2xl font-bold text-neutral-900">
          Who We Are
        </h2>
        <p className="text-neutral-600 leading-relaxed">
          World Peace curates minimal, durable everyday apparel and footwear —
          from breathable runners and heavyweight organic cotton tees to
          tailored oxford shirts and structured studio carryalls. Every item in
          our catalog is designed for comfort, longevity, and effortless daily
          styling.
        </p>
        <div className="pt-4">
          <Link href="/items/all-items" className="wp-button">
            Explore Store
          </Link>
        </div>
      </section>
    </main>
  );
}
