import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { posts } from "@/db/schema";

export async function GET() {
  try {
    const rows = db
      .select()
      .from(posts)
      .orderBy(desc(posts.publishedAt))
      .all();
    return NextResponse.json({ posts: rows });
  } catch (error) {
    console.error("Posts GET error:", error);
    return NextResponse.json(
      { error: "Failed to load newsstand posts" },
      { status: 500 }
    );
  }
}
