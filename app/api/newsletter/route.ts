import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { newsletterSubscribers } from "@/db/schema";
import { newsletterSchema } from "@/lib/validation";

export async function POST(request: Request) {
  const body = await request.json();
  const parsed = newsletterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid email address" },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const existing = (await db
    .select({ id: newsletterSubscribers.id })
    .from(newsletterSubscribers)
    .where(eq(newsletterSubscribers.email, email))
    .limit(1))[0];

  if (existing) {
    return NextResponse.json({
      message: "You're already subscribed to World Peace updates!",
      alreadySubscribed: true,
    });
  }

  (await db.insert(newsletterSubscribers).values({ email }));

  return NextResponse.json(
    {
      message: "Subscribed! Check your inbox for new drops and seasonal offers.",
      alreadySubscribed: false,
    },
    { status: 201 }
  );
}
