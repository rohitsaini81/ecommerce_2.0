import Link from "next/link";
import { collectionCards } from "@/lib/catalog";

export function CollectionsSection() {
  return (
    <section aria-label="Featured Collections" className="py-6">
      <div className="text-center px-6">
        <h2 className="font-brand-mono text-xl sm:text-2xl font-bold uppercase tracking-wide text-neutral-900">
          Collections
        </h2>
      </div>
      <div className="wp-collections-grid">
        {collectionCards.map((collection) => (
          <Link
            key={collection.id}
            href={`/items/${collection.type}`}
            className="wp-collection-card"
          >
            <div className="content">
              <div className="imgBx">
                <img src={collection.imgURL} alt={collection.imgAlt} />
              </div>
              <div className="contentBx">
                <h3>{collection.title}</h3>
                <span>{collection.subtitle}</span>
              </div>
            </div>
            <div className="sci">
              <span className="lineEffect" />
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
