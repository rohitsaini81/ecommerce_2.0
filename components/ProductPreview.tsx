"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { addToCart } from "@/store/cartSlice";
import { useAuth } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";
import type { ProductDTO, ReviewDTO } from "@/lib/types";
import {
  gsap,
  prefersReducedMotion,
  registerGsap,
  SplitText,
  WP_EASE,
} from "@/lib/gsap";

const Product3DBox = dynamic(
  () => import("@/components/Product3DBox").then((m) => m.Product3DBox),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-full bg-[#111114] text-white/70 flex flex-col items-center justify-center gap-3 font-brand-mono text-xs uppercase tracking-widest">
        <span className="w-8 h-8 rounded-lg border-2 border-[#c8ff00] border-t-transparent animate-spin" />
        Loading 3D view...
      </div>
    ),
  }
);

interface ProductPreviewProps {
  product: ProductDTO;
  initialReviews: ReviewDTO[];
  relatedProducts: ProductDTO[];
}

export function ProductPreview({
  product,
  initialReviews,
  relatedProducts,
}: ProductPreviewProps) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { user, wishlistIds, toggleWishlist } = useAuth();

  const sizeOptions = product.sizes
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const [selectedSize, setSelectedSize] = useState(sizeOptions[0] || "One Size");
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  const [show3D, setShow3D] = useState(false);

  const [reviews, setReviews] = useState<ReviewDTO[]>(initialReviews);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const rootRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const addBtnRef = useRef<HTMLButtonElement>(null);

  const isSaved = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  useEffect(() => {
    registerGsap();
    if (!rootRef.current || prefersReducedMotion()) return;

    const ctx = gsap.context(() => {
      let split: SplitText | null = null;
      if (titleRef.current) {
        split = new SplitText(titleRef.current, { type: "lines,words" });
        gsap.from(split.words, {
          yPercent: 110,
          opacity: 0,
          stagger: 0.05,
          duration: 0.85,
          ease: WP_EASE.expo,
        });
      }

      gsap.from("[data-stage-media]", {
        clipPath: "inset(12% 0% 0% 0% round 28px)",
        scale: 1.05,
        opacity: 0,
        duration: 1.05,
        ease: WP_EASE.expo,
      });

      gsap.from("[data-stage-detail]", {
        y: 24,
        opacity: 0,
        stagger: 0.07,
        duration: 0.75,
        delay: 0.15,
        ease: WP_EASE.expo,
      });

      gsap.from("[data-rating-bar]", {
        scaleX: 0,
        transformOrigin: "left center",
        stagger: 0.08,
        duration: 0.8,
        ease: WP_EASE.expo,
        scrollTrigger: {
          trigger: "[data-reviews-sec]",
          start: "top 80%",
          once: true,
        },
      });

      gsap.from("[data-review-card]", {
        y: 28,
        opacity: 0,
        stagger: 0.08,
        duration: 0.7,
        ease: WP_EASE.expo,
        scrollTrigger: {
          trigger: "[data-reviews-sec]",
          start: "top 75%",
          once: true,
        },
      });

      gsap.from("[data-rel-card]", {
        y: 36,
        opacity: 0,
        stagger: 0.08,
        duration: 0.75,
        ease: WP_EASE.expo,
        scrollTrigger: {
          trigger: "[data-rel-sec]",
          start: "top 82%",
          once: true,
        },
      });

      return () => split?.revert();
    }, rootRef);

    return () => ctx.revert();
  }, [product.id]);

  const handleImageMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imgRef.current || prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width - 0.5) * -14;
    const y = ((e.clientY - rect.top) / rect.height - 0.5) * -14;
    gsap.to(imgRef.current, {
      scale: 1.09,
      x,
      y,
      duration: 0.45,
      ease: "power2.out",
    });
  };

  const handleImageLeave = () => {
    if (!imgRef.current) return;
    gsap.to(imgRef.current, {
      scale: 1,
      x: 0,
      y: 0,
      duration: 0.65,
      ease: WP_EASE.expo,
    });
  };

  const handleAdd = async () => {
    if (outOfStock) return;
    if (addBtnRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        addBtnRef.current,
        { scale: 0.94 },
        { scale: 1, duration: 0.5, ease: WP_EASE.elastic }
      );
    }

    dispatch(
      addToCart({
        id: product.id,
        title: product.title,
        category: product.category,
        price: product.price,
        imageUrl: product.imageUrl,
        size: selectedSize,
        quantity,
      })
    );
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1500);

    if (user) {
      await fetch("/api/cart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          size: selectedSize,
          quantity,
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

  const handleReviewSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(null);

    if (!user) {
      router.push("/login");
      return;
    }

    setSubmittingReview(true);
    try {
      const res = await fetch(`/api/products/${product.id}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          rating,
          title: reviewTitle,
          comment: reviewComment,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewError(data.error ?? "Unable to save review.");
        return;
      }

      setReviews((prev) => {
        const filtered = prev.filter((r) => r.userId !== user.id);
        return [data.review, ...filtered];
      });
      setReviewTitle("");
      setReviewComment("");
      setReviewSuccess("Thank you! Your review has been posted.");
    } catch {
      setReviewError("Network error. Please try again.");
    } finally {
      setSubmittingReview(false);
    }
  };

  const ratingBuckets = [5, 4, 3, 2, 1].map((star) => ({
    star,
    count: reviews.filter((r) => r.rating === star).length,
    pct:
      reviews.length > 0
        ? (reviews.filter((r) => r.rating === star).length / reviews.length) * 100
        : 0,
  }));

  return (
    <main
      ref={rootRef}
      className="min-h-screen bg-[#f4f2ec] pt-24 pb-20 px-5 sm:px-8"
    >
      <div className="max-w-7xl mx-auto space-y-20">
        <div>
          <Link
            href={`/items/${product.category}`}
            className="text-xs font-brand-mono uppercase tracking-widest text-neutral-600 hover:text-black inline-flex items-center gap-2 mb-8"
          >
            &larr; Back to {product.category}
          </Link>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Sticky Parallax Media Stage */}
            <div className="lg:col-span-7 lg:sticky lg:top-24">
              <div
                data-stage-media
                onMouseMove={show3D ? undefined : handleImageMove}
                onMouseLeave={show3D ? undefined : handleImageLeave}
                className={`relative aspect-[4/4.2] rounded-[30px] overflow-hidden border border-black/10 shadow-2xl ${
                  show3D ? "bg-[#111114]" : "bg-[#e7e3da] cursor-zoom-in"
                }`}
              >
                {show3D ? (
                  <Product3DBox
                    imageUrl={product.imageUrl}
                    title={product.title}
                  />
                ) : (
                  <>
                    <img
                      ref={imgRef}
                      src={product.imageUrl}
                      alt={product.title}
                      className="w-full h-full object-cover will-change-transform"
                    />
                    <span className="absolute bottom-5 left-5 px-3 py-1.5 rounded-full bg-black/65 text-white text-[10px] font-brand-mono uppercase tracking-widest backdrop-blur-md">
                      Move cursor to inspect
                    </span>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setShow3D((prev) => !prev)}
                  aria-pressed={show3D}
                  className={`absolute top-5 right-5 z-20 inline-flex items-center gap-2 h-10 px-4 rounded-full font-brand-mono text-[11px] font-extrabold uppercase tracking-wider backdrop-blur-md border transition-all cursor-pointer shadow-lg ${
                    show3D
                      ? "bg-[#c8ff00] text-[#0b0b0c] border-[#0b0b0c]"
                      : "bg-[#0b0b0c]/85 text-[#c8ff00] border-white/15 hover:bg-[#c8ff00] hover:text-[#0b0b0c]"
                  }`}
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z" />
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96" />
                    <line x1="12" y1="22.08" x2="12" y2="12" />
                  </svg>
                  {show3D ? "Photo View" : "3D View"}
                </button>
              </div>
            </div>

            {/* Detail Rail */}
            <div className="lg:col-span-5 bg-white rounded-[30px] p-7 sm:p-9 border border-black/10 wp-box-shadow space-y-6">
              <div
                data-stage-detail
                className="flex items-center justify-between gap-3"
              >
                <span className="inline-flex px-3 py-1 rounded-full bg-[#0b0b0c] text-[#c8ff00] text-[10px] uppercase tracking-[0.2em] font-brand-mono font-bold">
                  {product.category}
                </span>
                {reviews.length > 0 && (
                  <span className="text-xs font-brand-mono text-amber-600 font-bold">
                    ★ {avgRating.toFixed(1)} ({reviews.length})
                  </span>
                )}
              </div>

              <h1
                ref={titleRef}
                className="font-display text-3xl sm:text-5xl font-black text-[#0b0b0c] leading-[0.98] overflow-hidden"
              >
                {product.title}
              </h1>

              <p
                data-stage-detail
                className="text-3xl font-black text-[#0b0b0c] font-brand-mono"
              >
                ₹{product.price.toFixed(2)}
              </p>

              <p
                data-stage-detail
                className="text-neutral-600 leading-relaxed text-sm sm:text-base"
              >
                {product.description}
              </p>

              {/* Size Selector */}
              <div data-stage-detail>
                <p className="text-[10px] uppercase tracking-[0.2em] font-brand-mono font-bold text-neutral-500 mb-2.5">
                  Select Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizeOptions.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[48px] h-11 px-3.5 rounded-full border text-xs font-brand-mono font-bold cursor-pointer transition-all ${
                        selectedSize === size
                          ? "bg-[#0b0b0c] text-[#c8ff00] border-[#0b0b0c] scale-105"
                          : "bg-white text-neutral-800 border-black/15 hover:border-black"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <p
                data-stage-detail
                className={`text-xs font-brand-mono font-bold uppercase tracking-wider ${
                  outOfStock
                    ? "text-red-600"
                    : product.stock <= 5
                    ? "text-amber-600"
                    : "text-emerald-700"
                }`}
              >
                {outOfStock
                  ? "Currently out of stock"
                  : product.stock <= 5
                  ? `Low Stock — Only ${product.stock} left`
                  : `In Stock • ${product.stock} ready to ship`}
              </p>

              {!outOfStock && (
                <div data-stage-detail className="flex items-center gap-4">
                  <span className="text-[10px] uppercase tracking-[0.2em] font-bold font-brand-mono text-neutral-500">
                    Qty
                  </span>
                  <div className="inline-flex items-center border border-black/15 rounded-full bg-neutral-50">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-10 h-10 font-bold hover:bg-black/5 rounded-l-full cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-10 text-center font-brand-mono font-bold text-sm">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(product.stock, q + 1))
                      }
                      className="w-10 h-10 font-bold hover:bg-black/5 rounded-r-full cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              <div data-stage-detail className="space-y-2.5 pt-2">
                <button
                  ref={addBtnRef}
                  type="button"
                  disabled={outOfStock}
                  onClick={handleAdd}
                  className="w-full h-14 rounded-full bg-[#0b0b0c] text-[#c8ff00] font-brand-mono font-extrabold text-sm uppercase tracking-wider hover:bg-[#1f4dff] hover:text-white disabled:bg-neutral-300 disabled:text-neutral-600 transition-colors cursor-pointer"
                >
                  {outOfStock
                    ? "Sold Out"
                    : added
                    ? "Added to Bag ✓"
                    : `Add to Bag — ₹${(product.price * quantity).toFixed(2)}`}
                </button>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleWishlist}
                    className={`h-11 rounded-full border font-brand-mono font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors ${
                      isSaved
                        ? "border-[#ff3d00] text-[#ff3d00] bg-red-50"
                        : "border-black/15 text-[#0b0b0c] hover:border-black"
                    }`}
                  >
                    {isSaved ? "♥ Saved" : "♡ Wishlist"}
                  </button>
                  <Link
                    href="/cart"
                    className="h-11 rounded-full border border-black/15 text-[#0b0b0c] font-brand-mono font-bold text-xs uppercase tracking-wider flex items-center justify-center hover:bg-black hover:text-white transition-colors"
                  >
                    Open Bag
                  </Link>
                </div>
              </div>

              <p
                data-stage-detail
                className="text-[11px] text-neutral-500 font-brand-mono pt-3 border-t border-black/10"
              >
                Free shipping over ₹100 • Code: <strong>WELCOME10</strong> for 10% off
              </p>
            </div>
          </div>
        </div>

        {/* Reviews Section with Animated Rating Distribution */}
        <section
          data-reviews-sec
          className="grid grid-cols-1 lg:grid-cols-12 gap-8"
        >
          <div className="lg:col-span-8 bg-white rounded-[28px] p-7 sm:p-9 border border-black/10 wp-box-shadow space-y-8">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-6 border-b border-black/10">
              <div>
                <h2 className="font-display text-3xl font-black">
                  Verified Reviews
                </h2>
                <p className="text-xs font-brand-mono text-neutral-500 mt-1">
                  {reviews.length} customer insight{reviews.length !== 1 ? "s" : ""}
                </p>
              </div>
              <div className="w-full sm:w-56 space-y-1.5">
                {ratingBuckets.map((b) => (
                  <div
                    key={b.star}
                    className="flex items-center gap-2 text-[11px] font-brand-mono"
                  >
                    <span className="w-7">{b.star}★</span>
                    <div className="flex-1 h-2 bg-neutral-100 rounded-full overflow-hidden">
                      <div
                        data-rating-bar
                        style={{ width: `${b.pct}%` }}
                        className="h-full bg-[#0b0b0c] rounded-full"
                      />
                    </div>
                    <span className="w-4 text-right text-neutral-500">
                      {b.count}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {reviews.length === 0 ? (
              <p className="text-neutral-500 font-brand-mono text-sm">
                No reviews yet. Be the first to rate this silhouette.
              </p>
            ) : (
              <div className="divide-y divide-black/10">
                {reviews.map((review) => (
                  <article
                    key={review.id}
                    data-review-card
                    className="py-5 first:pt-0"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-amber-500 text-sm">
                        {"★".repeat(review.rating)}
                        <span className="text-neutral-200">
                          {"★".repeat(5 - review.rating)}
                        </span>
                      </span>
                      <span className="text-[11px] text-neutral-400 font-brand-mono">
                        {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-lg text-[#0b0b0c] mt-1">
                      {review.title}
                    </h3>
                    <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
                      {review.comment}
                    </p>
                    <p className="text-[11px] text-neutral-400 font-brand-mono uppercase tracking-wider mt-2">
                      — {review.authorName}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 bg-[#0b0b0c] text-white rounded-[28px] p-7 h-fit space-y-4">
            <h3 className="font-display text-2xl font-bold">Write a Review</h3>
            {reviewSuccess && (
              <p className="text-xs p-3 rounded-xl bg-[#c8ff00]/15 border border-[#c8ff00]/40 text-[#c8ff00]">
                {reviewSuccess}
              </p>
            )}
            {reviewError && (
              <p className="text-xs p-3 rounded-xl bg-red-500/15 border border-red-400/40 text-red-300">
                {reviewError}
              </p>
            )}
            <form onSubmit={handleReviewSubmit} className="space-y-3">
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full h-11 px-3 rounded-xl bg-white/10 border border-white/15 text-sm text-white"
              >
                <option className="text-black" value={5}>5 Stars — Excellent</option>
                <option className="text-black" value={4}>4 Stars — Good</option>
                <option className="text-black" value={3}>3 Stars — Average</option>
                <option className="text-black" value={2}>2 Stars — Fair</option>
                <option className="text-black" value={1}>1 Star — Poor</option>
              </select>
              <input
                type="text"
                required
                placeholder="Review headline"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-white/10 border border-white/15 text-sm placeholder:text-white/40"
              />
              <textarea
                required
                rows={3}
                placeholder="Fit, comfort, material quality..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full p-3 rounded-xl bg-white/10 border border-white/15 text-sm placeholder:text-white/40"
              />
              <button
                type="submit"
                disabled={submittingReview}
                className="wp-button-acid w-full"
              >
                {user
                  ? submittingReview
                    ? "Posting..."
                    : "Publish Review"
                  : "Sign In to Review"}
              </button>
            </form>
          </aside>
        </section>

        {/* Related Products */}
        {relatedProducts.length > 0 && (
          <section data-rel-sec>
            <h2 className="font-display text-3xl sm:text-4xl font-black mb-8">
              You May Also Like
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {relatedProducts.map((rel) => (
                <div key={rel.id} data-rel-card>
                  <ProductCard product={rel} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}
