"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useAppDispatch } from "@/store/hooks";
import { addToCart } from "@/store/cartSlice";
import { useAuth } from "@/components/StoreProvider";
import type { ProductDTO } from "@/lib/types";
import { gsap, prefersReducedMotion, WP_EASE } from "@/lib/gsap";

interface ProductCardProps {
  product: ProductDTO;
}

export function ProductCard({ product }: ProductCardProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, wishlistIds, toggleWishlist } = useAuth();
  const [added, setAdded] = useState(false);

  const heartRef = useRef<HTMLButtonElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const isSaved = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;
  const defaultSize = product.sizes.split(",")[0]?.trim() || "One Size";

  const handleAddToCart = async () => {
    if (outOfStock) return;
    if (btnRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        btnRef.current,
        { scale: 0.92 },
        { scale: 1, duration: 0.45, ease: WP_EASE.elastic }
      );
    }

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
    if (heartRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        heartRef.current,
        { scale: 0.65, rotate: -14 },
        { scale: 1, rotate: 0, duration: 0.55, ease: WP_EASE.elastic }
      );
    }
    await toggleWishlist(product.id);
  };

  return (
    <article className="group bg-white rounded-3xl overflow-hidden border border-black/[0.07] hover:border-black/25 transition-all duration-300 flex flex-col h-full shadow-[0_10px_30px_-18px_rgba(0,0,0,0.2)] hover:shadow-[0_24px_50px_-20px_rgba(0,0,0,0.28)]">
      <div className="relative aspect-[4/4.2] w-full overflow-hidden bg-[#edeae3]">
        <Link href={`/item/${product.id}`} className="block w-full h-full">
          <img
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-cover wp-img-zoom"
          />
        </Link>

        <button
          ref={heartRef}
          type="button"
          aria-label={isSaved ? "Remove from wishlist" : "Save to wishlist"}
          onClick={handleWishlist}
          className="absolute top-3.5 right-3.5 w-9 h-9 rounded-full bg-white/90 hover:bg-white backdrop-blur-md shadow flex items-center justify-center cursor-pointer transition-transform"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill={isSaved ? "#ff3d00" : "none"}
            stroke={isSaved ? "#ff3d00" : "#0b0b0c"}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
          </svg>
        </button>

        {outOfStock ? (
          <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-[#0b0b0c] text-white text-[10px] font-bold uppercase tracking-widest font-brand-mono">
            Sold Out
          </span>
        ) : product.featured ? (
          <span className="absolute top-3.5 left-3.5 px-2.5 py-1 rounded-full bg-[#c8ff00] text-[#0b0b0c] text-[10px] font-extrabold uppercase tracking-widest font-brand-mono">
            Featured
          </span>
        ) : null}

        {/* Floating quick-add drawer on hover */}
        <div className="absolute inset-x-3 bottom-3 flex gap-2 translate-y-2 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 transition-all duration-300">
          <button
            ref={btnRef}
            type="button"
            disabled={outOfStock}
            onClick={handleAddToCart}
            className="flex-1 h-10 rounded-full bg-[#0b0b0c]/92 hover:bg-[#c8ff00] hover:text-[#0b0b0c] text-white backdrop-blur-md text-[11px] font-extrabold font-brand-mono uppercase tracking-wider disabled:bg-neutral-400 cursor-pointer transition-colors"
          >
            {outOfStock ? "Sold Out" : added ? "Added ✓" : "+ Quick Add"}
          </button>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-between gap-3">
        <div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400 font-brand-mono">
              {product.category}
            </span>
            {product.reviewCount && product.reviewCount > 0 ? (
              <span className="text-[11px] font-brand-mono text-amber-600 font-bold">
                ★ {product.avgRating?.toFixed(1)} ({product.reviewCount})
              </span>
            ) : null}
          </div>
          <Link href={`/item/${product.id}`}>
            <h3 className="font-display text-lg font-bold text-[#0b0b0c] mt-1 line-clamp-1 group-hover:text-[#1f4dff] transition-colors">
              {product.title}
            </h3>
          </Link>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-black/[0.06]">
          <p className="text-base font-extrabold text-[#0b0b0c] font-brand-mono">
            ₹{product.price.toFixed(2)}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={outOfStock}
              onClick={handleAddToCart}
              className="md:hidden h-8 px-3 rounded-full bg-black text-white text-[10px] font-brand-mono font-bold uppercase"
            >
              {outOfStock ? "Out" : added ? "Added" : "Add"}
            </button>
            <Link
              href={`/item/${product.id}`}
              className="text-[11px] font-brand-mono uppercase tracking-wider font-bold text-neutral-500 hover:text-black transition-colors"
            >
              View &rarr;
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
