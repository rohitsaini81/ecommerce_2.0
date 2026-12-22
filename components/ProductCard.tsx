"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useAppDispatch } from "@/store/hooks";
import { addToCart } from "@/store/cartSlice";
import { useAuth } from "@/components/StoreProvider";
import type { ProductDTO } from "@/lib/types";

interface ProductCardProps {
  product: ProductDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const [added, setAdded] = useState(false);

  const isSaved = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;
  const defaultSize = product.sizes.split(",")[0]?.trim() || "One Size";

  const handleAddToCart = async () => {
    if (outOfStock) return;
    dispatch(
      addToCart({
        id: product.id,
        title: product.title,
        category: product.category,
        price: product.price,
        imageUrl: product.imageUrl,
        size: defaultSize,
        quantity: 1,
      })
    );

    setAdded(true);
    window.setTimeout(() => setAdded(false), 1200);

    if (user) {
      await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          size: defaultSize,
          quantity: 1,
        }),
      }).catch(() => {});
    }
  };

  const handleWishlist = async () => {
    if (!user) {
      router.push("/login");
      return;
    }
    await toggleWishlist(product.id);
  };

  return (
    <article className="wp-item-card wp-box-shadow relative">
      <div className="h-[52%] w-full overflow-hidden bg-neutral-100 relative">
        <Link href={`/item/${product.id}`} className="block w-full h-full">
          <img
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
          />
        </Link>

        <button
          type="button"
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
          onClick={handleWishlist}
          className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow flex items-center justify-center cursor-pointer"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={isSaved ? "#ef4444" : "none"}
            stroke={isSaved ? "#ef4444" : "#111111"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        {outOfStock ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-neutral-900/85 text-white text-[10px] font-bold uppercase font-brand-mono">
            Sold Out
          </span>
        ) : product.featured ? (
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-white/90 text-black text-[10px] font-bold uppercase font-brand-mono">
            Featured
          </span>
        ) : null}
      </div>

      <div className="detail-part flex-1 p-4 flex flex-col justify-between text-left">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-neutral-500 font-brand-mono">
              {product.category}
            </span>
            {product.reviewCount && product.reviewCount > 0 ? (
              <span className="text-xs font-brand-mono text-amber-600 font-semibold">
                ★ {product.avgRating?.toFixed(1)} ({product.reviewCount})
              </span>
            ) : null}
          </div>
          <Link href={`/item/${product.id}`}>
            <h3 className="text-base font-bold text-neutral-900 mt-1 line-clamp-1 hover:underline">
              {product.title}
            </h3>
          </Link>
          <p className="text-lg font-bold text-neutral-900 mt-1 font-brand-mono">
            ₹{product.price.toFixed(2)}
          </p>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <button
            type="button"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className="flex-1 h-10 rounded-md bg-black text-white text-xs sm:text-sm font-semibold hover:bg-neutral-800 disabled:bg-neutral-300 transition-colors cursor-pointer disabled:cursor-not-allowed"
          >
            {outOfStock ? "Out of Stock" : added ? "Added!" : "Add to Cart"}
          </button>
          <Link
            href={`/item/${product.id}`}
            className="h-10 px-3 rounded-md border border-neutral-300 text-neutral-900 text-xs sm:text-sm font-semibold flex items-center justify-center hover:bg-neutral-100 transition-colors"
          >
            Preview
          </Link>
        </div>
      </div>
    </article>
  );
}
