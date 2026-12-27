import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { cacheLife } from "next/cache";
import Link from "next/link";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { NewsstandView } from "@/components/NewsstandView";

async function getPublishedPosts() {
  "use cache";
  cacheLife("hours");
  return await db.select().from(posts).orderBy(desc(posts.publishedAt));
}

async function NewsstandFeed() {
  try {
    const articles = await getPublishedPosts();
    return (
      <NewsstandView
        articles={articles.map((p) => ({
          id: p.id,
          slug: p.slug,
          title: p.title,
          excerpt: p.excerpt,
          content: p.content,
          imageUrl: p.imageUrl,
          publishedAt: p.publishedAt.toISOString(),
        }))}
      />
    );
  } catch (error) {
    console.error("Failed to load published posts:", error);

    return (
      <main className="min-h-screen bg-[#f9f6ee] text-[#171614] pt-32 pb-24 px-6">
        <section
          role="alert"
          className="mx-auto max-w-xl rounded-3xl border border-black/10 bg-white p-8 text-center shadow-sm"
        >
          <h1 className="font-display text-3xl font-black">Stories are unavailable</h1>
          <p className="mt-3 text-neutral-600">
            We couldn’t load the newsstand right now. Please try again shortly.
          </p>
          <Link
            href="/blogs"
            className="wp-button mt-6 inline-flex"
          >
            Try again
          </Link>
        </section>
      </main>
    );
  }
}

export default function BlogsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#f9f6ee] pt-32 px-6 text-center font-brand-mono text-neutral-500">
          Loading stories...
        </main>
      }
    >
      <NewsstandFeed />
    </Suspense>
  );
}
