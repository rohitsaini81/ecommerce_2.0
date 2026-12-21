import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, reviews } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { reviewSchema } from "@/lib/validation";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  const rows = db
    .select()
    .from(reviews)
    .where(eq(reviews.productId, productId))
    .orderBy(desc(reviews.createdAt))
    .all();

  return NextResponse.json({
    reviews: rows.map((r) => ({
      ...r,
      createdAt: r.createdAt.toISOString(),
    })),
  });
}

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json(
      { error: "Please sign in to submit a review" },
      { status: 401 }
    );
  }

  const { id } = await context.params;
  const productId = Number(id);
  if (!Number.isInteger(productId) || productId <= 0) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  const product = db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1)
    .get();

  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  const body = await request.json();
  const parsed = reviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid review" },
      { status: 400 }
    );
  }

  const saved = db
    .insert(reviews)
    .values({
      productId,
      userId: user.id,
      authorName: user.name,
      rating: parsed.data.rating,
      title: parsed.data.title,
      comment: parsed.data.comment,
    })
    .onConflictDoUpdate({
      target: [reviews.userId, reviews.productId],
      set: {
        authorName: user.name,
        rating: parsed.data.rating,
        title: parsed.data.title,
        comment: parsed.data.comment,
      },
    })
    .returning()
    .get();

  return NextResponse.json(
    { review: { ...saved, createdAt: saved.createdAt.toISOString() } },
    { status: 201 }
  );
}
