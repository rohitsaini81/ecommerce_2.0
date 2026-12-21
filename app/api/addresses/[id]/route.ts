import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { addresses } from "@/db/schema";
import { getCurrentUser } from "@/lib/auth";
import { addressSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const addrId = Number(id);
  if (!Number.isInteger(addrId) || addrId <= 0) {
    return NextResponse.json({ error: "Invalid address ID" }, { status: 400 });
  }

  const body = await request.json();
  const parsed = addressSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid address update" },
      { status: 400 }
    );
  }

  const updated = (await db.transaction(async (tx) => {
    if (parsed.data.isDefault) {
      (await tx.update(addresses)
        .set({ isDefault: false })
        .where(eq(addresses.userId, user.id)));
    }

    return (await tx
      .update(addresses)
      .set(parsed.data)
      .where(and(eq(addresses.id, addrId), eq(addresses.userId, user.id)))
      .returning())[0];
  }));

  if (!updated) {
    return NextResponse.json({ error: "Address not found" }, { status: 404 });
  }

  return NextResponse.json({ address: updated });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const addrId = Number(id);
  if (!Number.isInteger(addrId) || addrId <= 0) {
    return NextResponse.json({ error: "Invalid address ID" }, { status: 400 });
  }

  (await db.delete(addresses)
    .where(and(eq(addresses.id, addrId), eq(addresses.userId, user.id))));

  return NextResponse.json({ success: true });
}
