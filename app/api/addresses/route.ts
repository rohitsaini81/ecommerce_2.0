import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { addressSchema } from "@/lib/validation";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rows = (await db
    .select()
    .from(addresses)
    .where(eq(addresses.userId, user.id))
    .orderBy(desc(addresses.isDefault), desc(addresses.id)));

  return NextResponse.json({ addresses: rows });
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const parsed = addressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid address" },
      { status: 400 }
    );
  }

  const created = (await db.transaction(async (tx) => {
    if (parsed.data.isDefault) {
      (await tx.update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, user.id)));
    }

    return (await tx
      .insert(addresses)
      .values({
        userId: user.id,
        label: parsed.data.label,
        fullName: parsed.data.fullName,
        street: parsed.data.street,
        city: parsed.data.city,
        postalCode: parsed.data.postalCode,
        country: parsed.data.country,
        phone: parsed.data.phone || null,
        isDefault: parsed.data.isDefault,
      })
      .returning())[0];
  }));

  return NextResponse.json({ address: created }, { status: 201 });
}
