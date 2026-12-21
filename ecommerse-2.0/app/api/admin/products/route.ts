import { NextResponse } from "next/server";
import { desc } from "drizzle-orm";
import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdminUser } from "@/lib/auth";
import { adminProductSchema } from "@/lib/validation";

export async function GET() {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }
  const rows = db.select().from(products).orderBy(desc(products.id)).all();
  return NextResponse.json({ products: rows });
}

export async function POST(request: Request) {
  const admin = await requireAdminUser();
  if (!admin) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 });
  }

  try {
    const body = await request.json();
    const parsed = adminProductSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid product data" },
        { status: 400 }
      );
    }

    const created = db
      .insert(products)
      .values(parsed.data)
      .returning()
      .get();

    return NextResponse.json({ product: created }, { status: 201 });
  } catch (error) {
    console.error("Admin product create error:", error);
    return NextResponse.json(
      { error: "Unable to create product (slug may already exist)" },
      { status: 409 }
    );
  }
}
