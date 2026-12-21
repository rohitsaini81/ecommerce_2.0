import { scryptSync, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import { db } from "./index";
import {
  addresses,
  coupons,
  posts,
  products,
  reviews,
  users,
} from "./schema";

const seedProducts = [
  {
    slug: "classic-runner-shoes",
    title: "Classic Runner Shoes",
    category: "shoes",
    price: 89.99,
    description:
      "Lightweight everyday runners crafted with breathable knit uppers and responsive cushioned soles built for city miles.",
    imageUrl: "/images/collections/shoes1.jpg",
    sizes: "7,8,9,10,11,12",
    stock: 32,
    featured: true,
  },
  {
    slug: "urban-drift-sneakers",
    title: "Urban Drift Sneakers",
    category: "shoes",
    price: 109.5,
    description:
      "Low-profile court sneakers finished with soft suede accents and durable rubber outsoles for versatile daily styling.",
    imageUrl: "/images/collections/shoes2.jpg",
    sizes: "7,8,9,10,11,12",
    stock: 20,
    featured: true,
  },
  {
    slug: "heritage-street-low",
    title: "Heritage Street Low",
    category: "shoes",
    price: 94.0,
    description:
      "Crisp silhouette inspired by vintage track footwear, engineered with padded collars and arch support.",
    imageUrl: "/images/shoes/shoes01.jpeg",
    sizes: "7,8,9,10,11",
    stock: 18,
    featured: false,
  },
  {
    slug: "stride-flex-pro",
    title: "Stride Flex Pro",
    category: "shoes",
    price: 124.0,
    description:
      "Performance knit trainers offering secure lockdown and high-rebound foam cushioning from morning workouts to evening errands.",
    imageUrl: "/images/shoes/shoes02.jpeg",
    sizes: "8,9,10,11,12",
    stock: 15,
    featured: false,
  },
  {
    slug: "aero-canvas-step",
    title: "Aero Canvas Step",
    category: "shoes",
    price: 74.99,
    description:
      "Easy slip-on comfort paired with rugged canvas overlays that break in effortlessly with every wear.",
    imageUrl: "/images/shoes/shoes03.jpeg",
    sizes: "7,8,9,10,11",
    stock: 28,
    featured: false,
  },
  {
    slug: "monolith-court-leather",
    title: "Monolith Court Leather",
    category: "shoes",
    price: 138.0,
    description:
      "Full-grain leather upper with minimal branding and tonal stitching — a timeless staple for any wardrobe.",
    imageUrl: "/images/shoes/shoes04.jpeg",
    sizes: "8,9,10,11,12",
    stock: 12,
    featured: false,
  },
  {
    slug: "everyday-essential-tee",
    title: "Everyday Essential Tee",
    category: "t-shirts",
    price: 34.0,
    description:
      "Heavyweight combed organic cotton tee cut in a relaxed boxy drape with reinforced ribbed collar.",
    imageUrl: "/images/collections/tshirt.jpg",
    sizes: "XS,S,M,L,XL",
    stock: 50,
    featured: true,
  },
  {
    slug: "peace-edition-tee-pack",
    title: "Peace Edition Tee Pack",
    category: "t-shirts",
    price: 79.0,
    description:
      "Curated trio of garment-dyed crewnecks in muted earth and mono tones designed to layer cleanly year-round.",
    imageUrl: "/images/collections/tshirts.jpg",
    sizes: "S,M,L,XL",
    stock: 30,
    featured: true,
  },
  {
    slug: "atelier-oxford-set",
    title: "Atelier Oxford Set",
    category: "pant-shirts",
    price: 118.0,
    description:
      "Tailored cotton oxford shirt paired with straight-leg chinos for effortless smart-casual versatility.",
    imageUrl: "/images/collections/pantshirt.jpg",
    sizes: "S,M,L,XL",
    stock: 22,
    featured: true,
  },
  {
    slug: "linen-weekend-shirt",
    title: "Linen Weekend Shirt",
    category: "pant-shirts",
    price: 68.5,
    description:
      "Breathable European linen blend button-down with mother-of-pearl buttons and a softly structured collar.",
    imageUrl: "/images/brand/shirt2.jpg",
    sizes: "XS,S,M,L,XL",
    stock: 26,
    featured: false,
  },
  {
    slug: "minimalist-studio-tote",
    title: "Minimalist Studio Tote",
    category: "bags",
    price: 64.0,
    description:
      "Structured everyday carryall sized for laptops, notebooks, and daily essentials with internal organizer pockets.",
    imageUrl: "/images/brand/bags.jpg",
    sizes: "One Size",
    stock: 19,
    featured: true,
  },
  {
    slug: "classic-crossbody-bag",
    title: "Classic Crossbody Bag",
    category: "bags",
    price: 54.0,
    description:
      "Compact silhouette crafted in matte vegan leather with adjustable strap and brushed metal hardware.",
    imageUrl: "/images/brand/bags2.jpg",
    sizes: "One Size",
    stock: 24,
    featured: false,
  },
];

const seedPosts = [
  {
    slug: "introducing-the-peace-collection",
    title: "Introducing The Peace Autumn Collection",
    excerpt:
      "Minimal silhouettes, heavyweight organic fabrics, and everyday footwear crafted to last beyond a single season.",
    content:
      "Our latest collection brings together clean tailoring and comfortable street footwear. Every piece starts with breathable natural fibers, balanced proportions, and durable stitching designed to age gracefully through daily wear.",
    imageUrl: "/images/brand/cloths.jpg",
    publishedAt: new Date("2026-10-15T10:00:00Z"),
  },
  {
    slug: "behind-our-footwear-line",
    title: "Behind Our Footwear Line: Comfort First",
    excerpt:
      "A closer look at the knit uppers, cushioned midsoles, and court-inspired profiles powering our shoe collection.",
    content:
      "Good footwear should never force a choice between silhouette and support. We tested dozens of outsole compounds and heel geometries to deliver sneakers that feel broken-in right out of the box.",
    imageUrl: "/images/brand/shoesman.jpg",
    publishedAt: new Date("2026-11-02T10:00:00Z"),
  },
  {
    slug: "seasonal-archive-highlights",
    title: "Seasonal Highlights & Wardrobe Staples",
    excerpt:
      "How to pair our heavyweight tees, tailored shirts, and carryall bags for effortless transitions.",
    content:
      "A thoughtful wardrobe relies on versatile anchors. Start with crisp mono-toned tees, layer with relaxed oxford shirts, and finish with classic sneakers and structured everyday bags.",
    imageUrl: "/images/brand/bags2.jpg",
    publishedAt: new Date("2026-11-28T10:00:00Z"),
  },
];

const seedCoupons = [
  {
    code: "WELCOME10",
    discountType: "percent",
    discountValue: 10,
    minOrderAmount: 0,
    active: true,
  },
  {
    code: "PEACE20",
    discountType: "fixed",
    discountValue: 20,
    minOrderAmount: 100,
    active: true,
  },
  {
    code: "FREESHIP",
    discountType: "shipping",
    discountValue: 0,
    minOrderAmount: 0,
    active: true,
  },
];

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

async function seed() {
  for (const product of seedProducts) {
    db.insert(products)
      .values(product)
      .onConflictDoNothing({ target: products.slug })
      .run();
  }

  for (const post of seedPosts) {
    db.insert(posts)
      .values(post)
      .onConflictDoNothing({ target: posts.slug })
      .run();
  }

  for (const coupon of seedCoupons) {
    db.insert(coupons)
      .values(coupon)
      .onConflictDoNothing({ target: coupons.code })
      .run();
  }

  db.insert(users)
    .values({
      name: "Demo User",
      email: "demo@worldpeace.shop",
      passwordHash: hashPassword("password123"),
      phone: "+1-555-0100",
      role: "customer",
    })
    .onConflictDoNothing({ target: users.email })
    .run();

  db.insert(users)
    .values({
      name: "Store Admin",
      email: "admin@worldpeace.shop",
      passwordHash: hashPassword("admin123"),
      phone: "+1-555-0199",
      role: "admin",
    })
    .onConflictDoNothing({ target: users.email })
    .run();

  const demoUser = db
    .select()
    .from(users)
    .where(eq(users.email, "demo@worldpeace.shop"))
    .limit(1)
    .get();

  const adminUser = db
    .select()
    .from(users)
    .where(eq(users.email, "admin@worldpeace.shop"))
    .limit(1)
    .get();

  const firstProduct = db
    .select()
    .from(products)
    .where(eq(products.slug, "classic-runner-shoes"))
    .limit(1)
    .get();

  const teeProduct = db
    .select()
    .from(products)
    .where(eq(products.slug, "everyday-essential-tee"))
    .limit(1)
    .get();

  if (demoUser) {
    const existingAddresses = db
      .select()
      .from(addresses)
      .where(eq(addresses.userId, demoUser.id))
      .all();

    if (existingAddresses.length === 0) {
      db.insert(addresses)
        .values({
          userId: demoUser.id,
          label: "Home",
          fullName: "Demo User",
          street: "420 Peace Avenue, Apt 4B",
          city: "Portland",
          postalCode: "97205",
          country: "United States",
          phone: "+1-555-0100",
          isDefault: true,
        })
        .run();
    }

    if (firstProduct) {
      db.insert(reviews)
        .values({
          productId: firstProduct.id,
          userId: demoUser.id,
          authorName: demoUser.name,
          rating: 5,
          title: "All-day comfort",
          comment:
            "Wore these straight out of the box for a full day walking downtown. Cushioning feels great and the knit breathes well.",
        })
        .onConflictDoNothing()
        .run();
    }

    if (teeProduct) {
      db.insert(reviews)
        .values({
          productId: teeProduct.id,
          userId: demoUser.id,
          authorName: demoUser.name,
          rating: 5,
          title: "Heavyweight drape is spot on",
          comment:
            "Thick soft cotton that holds its collar shape after multiple washes. Already ordered two more colors.",
        })
        .onConflictDoNothing()
        .run();
    }
  }

  if (adminUser && firstProduct) {
    db.insert(reviews)
      .values({
        productId: firstProduct.id,
        userId: adminUser.id,
        authorName: "Alex (Verified Buyer)",
        rating: 4,
        title: "Clean everyday runner",
        comment:
          "True to size and super versatile with chinos or shorts. Minimalist branding looks sharp.",
      })
      .onConflictDoNothing()
      .run();
  }

  console.log("Database seeded successfully.");
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
