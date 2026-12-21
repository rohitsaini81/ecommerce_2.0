"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { addToCart } from "@/store/cartSlice";
import { useAuth } from "@/components/StoreProvider";
import { ProductCard } from "@/components/ProductCard";
import type { ProductDTO, ReviewDTO } from "@/lib/types";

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

  const [reviews, setReviews] = useState<ReviewDTO[]>(initialReviews);
  const [rating, setRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState<string | null>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  const isSaved = wishlistIds.includes(product.id);
  const outOfStock = product.stock <= 0;

  const avgRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  const handleAdd = async () => {
    if (outOfStock) return;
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

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-14">
      <div>
        <Link
          href={`/items/${product.category}`}
          className="text-sm font-brand-mono text-neutral-600 hover:text-black inline-flex items-center gap-1 mb-6"
        >
          &larr; Back to {product.category}
        </Link>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10 bg-white rounded-2xl wp-box-shadow p-6 sm:p-8">
          <div className="aspect-square rounded-xl overflow-hidden bg-neutral-100">
            <img
              src={product.imageUrl}
              alt={product.title}
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between gap-3">
                <span className="inline-block px-3 py-1 rounded-full bg-neutral-100 text-neutral-700 text-xs uppercase tracking-wider font-brand-mono font-semibold">
                  {product.category}
                </span>
                {reviews.length > 0 && (
                  <span className="text-sm font-brand-mono text-amber-600 font-semibold">
                    {"★".repeat(Math.round(avgRating))}{" "}
                    {avgRating.toFixed(1)} ({reviews.length} review
                    {reviews.length !== 1 ? "s" : ""})
                  </span>
                )}
              </div>

              <h1 className="text-3xl font-bold text-neutral-900 mt-4 font-brand-mono">
                {product.title}
              </h1>
              <p className="text-2xl font-bold text-neutral-900 mt-3 font-brand-mono">
                ${product.price.toFixed(2)}
              </p>
              <p className="text-neutral-600 mt-5 leading-relaxed">
                {product.description}
              </p>

              {/* Size Selector */}
              <div className="mt-6">
                <p className="text-xs uppercase tracking-wider font-brand-mono font-semibold text-neutral-600 mb-2">
                  Select Size
                </p>
                <div className="flex flex-wrap gap-2">
                  {sizeOptions.map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => setSelectedSize(size)}
                      className={`min-w-[44px] h-10 px-3 rounded-md border text-sm font-brand-mono font-semibold cursor-pointer transition-colors ${
                        selectedSize === size
                          ? "bg-black text-white border-black"
                          : "bg-white text-neutral-800 border-neutral-300 hover:border-black"
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>

              <p
                className={`text-sm mt-5 font-brand-mono font-semibold ${
                  outOfStock
                    ? "text-red-600"
                    : product.stock <= 5
                    ? "text-amber-600"
                    : "text-green-700"
                }`}
              >
                {outOfStock
                  ? "Currently out of stock"
                  : product.stock <= 5
                  ? `Only ${product.stock} left in stock!`
                  : `In stock (${product.stock} available)`}
              </p>
            </div>

            <div className="space-y-4">
              {!outOfStock && (
                <div className="flex items-center gap-4">
                  <span className="text-sm font-semibold font-brand-mono">
                    Qty
                  </span>
                  <div className="inline-flex items-center border border-neutral-300 rounded-md">
                    <button
                      type="button"
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 font-bold hover:bg-neutral-100 cursor-pointer"
                    >
                      -
                    </button>
                    <span className="w-10 text-center font-brand-mono font-semibold">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((q) => Math.min(product.stock, q + 1))
                      }
                      className="w-9 h-9 font-bold hover:bg-neutral-100 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  disabled={outOfStock}
                  onClick={handleAdd}
                  className="flex-1 h-12 rounded-md bg-black text-white font-brand-mono font-bold hover:bg-neutral-800 disabled:bg-neutral-300 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  {outOfStock
                    ? "Sold Out"
                    : added
                    ? "Added to Cart!"
                    : "Add to Cart"}
                </button>
                <button
                  type="button"
                  onClick={handleWishlist}
                  className={`h-12 px-5 rounded-md border font-brand-mono font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    isSaved
                      ? "border-red-500 text-red-600 bg-red-50"
                      : "border-neutral-300 text-neutral-900 hover:border-black"
                  }`}
                >
                  {isSaved ? "♥ Saved" : "♡ Save"}
                </button>
                <Link
                  href="/cart"
                  className="h-12 px-5 rounded-md border border-black text-black font-brand-mono font-bold flex items-center justify-center hover:bg-neutral-100 transition-colors"
                >
                  Cart
                </Link>
              </div>
              <p className="text-xs text-neutral-500 font-brand-mono">
                Free shipping on orders over $100 • Use code WELCOME10 for 10% off
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Reviews Section */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white rounded-2xl wp-box-shadow p-6 sm:p-8">
          <h2 className="text-xl font-bold font-brand-mono mb-6">
            Customer Reviews ({reviews.length})
          </h2>

          {reviews.length === 0 ? (
            <p className="text-neutral-500 font-brand-mono text-sm">
              No reviews yet. Be the first to review this piece!
            </p>
          ) : (
            <div className="divide-y divide-neutral-200">
              {reviews.map((review) => (
                <article key={review.id} className="py-5 first:pt-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-amber-500 font-bold text-sm">
                      {"★".repeat(review.rating)}
                      <span className="text-neutral-300">
                        {"★".repeat(5 - review.rating)}
                      </span>
                    </span>
                    <span className="text-xs text-neutral-500 font-brand-mono">
                      {new Date(review.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <h3 className="font-bold text-neutral-900 mt-1">
                    {review.title}
                  </h3>
                  <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
                    {review.comment}
                  </p>
                  <p className="text-xs text-neutral-500 font-brand-mono mt-2">
                    — {review.authorName}
                  </p>
                </article>
              ))}
            </div>
          )}
        </div>

        <aside className="bg-white rounded-2xl wp-box-shadow p-6 h-fit">
          <h3 className="text-lg font-bold font-brand-mono mb-4">
            Write a Review
          </h3>
          {reviewSuccess && (
            <p className="text-xs p-2.5 rounded bg-green-50 border border-green-200 text-green-700 mb-3">
              {reviewSuccess}
            </p>
          )}
          {reviewError && (
            <p className="text-xs p-2.5 rounded bg-red-50 border border-red-200 text-red-700 mb-3">
              {reviewError}
            </p>
          )}
          <form onSubmit={handleReviewSubmit} className="space-y-3">
            <div>
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                Rating
              </label>
              <select
                value={rating}
                onChange={(e) => setRating(Number(e.target.value))}
                className="w-full h-10 px-3 border border-neutral-300 rounded-md text-sm"
              >
                <option value={5}>5 Stars — Excellent</option>
                <option value={4}>4 Stars — Good</option>
                <option value={3}>3 Stars — Average</option>
                <option value={2}>2 Stars — Fair</option>
                <option value={1}>1 Star — Poor</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                Title
              </label>
              <input
                type="text"
                required
                placeholder="Great fit and quality"
                value={reviewTitle}
                onChange={(e) => setReviewTitle(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-md text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold font-brand-mono mb-1">
                Comment
              </label>
              <textarea
                required
                rows={3}
                placeholder="Share your experience with this product..."
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="w-full p-2.5 border border-neutral-300 rounded-md text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={submittingReview}
              className="w-full h-10 rounded-md bg-black text-white text-sm font-brand-mono font-bold hover:bg-neutral-800 cursor-pointer disabled:bg-neutral-400"
            >
              {user
                ? submittingReview
                  ? "Posting..."
                  : "Post Review"
                : "Sign In to Review"}
            </button>
          </form>
        </aside>
      </section>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section>
          <h2 className="text-2xl font-bold font-brand-mono mb-6">
            You May Also Like
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {relatedProducts.map((rel) => (
              <ProductCard key={rel.id} product={rel} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
