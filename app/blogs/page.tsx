import { Suspense } from "react";
import { desc } from "drizzle-orm";
import { cacheLife } from "next/cache";
import { db } from "@/db";
import { posts } from "@/db/schema";

async function getPublishedPosts() {
  "use cache";
  cacheLife("hours");
  return (await db.select().from(posts).orderBy(desc(posts.publishedAt)));
}

async function NewsstandFeed() {
  const articles = await getPublishedPosts();

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
      {articles.map((post) => (
        <article
          key={post.id}
          className="bg-white rounded-2xl overflow-hidden wp-box-shadow flex flex-col"
        >
          <div className="h-52 w-full overflow-hidden bg-neutral-100">
            <img
              src={post.imageUrl}
              alt={post.title}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="p-6 flex-1 flex flex-col">
            <time className="text-xs font-brand-mono text-neutral-500 uppercase tracking-wider">
              {new Date(post.publishedAt).toLocaleDateString("en-US", {
                year: "numeric",
                month: "short",
                day: "numeric",
              })}
            </time>
            <h2 className="text-lg font-bold text-neutral-900 mt-2 font-brand-mono">
              {post.title}
            </h2>
            <p className="text-sm text-neutral-600 mt-2 leading-relaxed">
              {post.excerpt}
            </p>
            <p className="text-sm text-neutral-500 mt-4 leading-relaxed">
              {post.content}
            </p>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function BlogsPage() {
  return (
    <main className="max-w-6xl mx-auto px-6 py-12">
      <div className="text-center mb-10">
        <p className="text-xs uppercase tracking-widest text-neutral-500 font-brand-mono">
          World Peace Editorial
        </p>
        <h1 className="text-3xl font-bold font-brand-mono text-neutral-900 mt-2">
          Newstand
        </h1>
      </div>

      <Suspense
        fallback={
          <p className="text-center font-brand-mono text-neutral-500 py-12">
            Loading stories...
          </p>
        }
      >
        <NewsstandFeed />
      </Suspense>
    </main>
  );
}
