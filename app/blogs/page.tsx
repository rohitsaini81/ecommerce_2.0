import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { db } from "@/db";
import { posts } from "@/db/schema";
import { NewsstandView } from "@/components/NewsstandView";

async function getPublishedPosts() {
  "use cache";
  cacheLife("hours");
  return await db.select().from(posts).orderBy(desc(posts.publishedAt));
}

async function NewsstandFeed() {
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
