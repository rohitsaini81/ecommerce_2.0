-- Combined Idempotent Seed File for Supabase (PostgreSQL)
-- Run after supabase/migrations/0001_initial_schema.sql
-- Safe to run multiple times (uses ON CONFLICT DO NOTHING / NOT EXISTS)

BEGIN;

-- 1. Users (scrypt salt:hex hashes compatible with lib/auth.ts)
-- demo@worldpeace.shop  / password123 (customer)
-- admin@worldpeace.shop / admin123    (admin)
INSERT INTO public.users (name, email, password_hash, phone, role)
VALUES
  (
    'Demo User',
    'demo@worldpeace.shop',
    'a1b2c3d4e5f60718293a4b5c6d7e8f90:bd2a0d77b0b3bb3fb91967ef947b311b65783ebacd8eaaa0b773bee021252e0c186602982b6ef9824ffdac2449f9d5f9bdc892479778e2d6c2c9e748927e4c12',
    '+1-555-0100',
    'customer'
  ),
  (
    'Store Admin',
    'admin@worldpeace.shop',
    '0f1e2d3c4b5a69788796a5b4c3d2e1f0:3fe47cec03b411e422cffb153653a9dc6ca0771e81b258ed087eee6c1d1ea16a5d12cda237c6f3bc0a6c22651a5824fcde6de33cbe5b2d59ee50eeb87474a0c2',
    '+1-555-0199',
    'admin'
  )
ON CONFLICT (email) DO NOTHING;

-- 2. Products
INSERT INTO public.products (slug, title, category, price, description, image_url, sizes, stock, featured)
VALUES
  ('classic-runner-shoes', 'Classic Runner Shoes', 'shoes', 89.99,
   'Lightweight everyday runners crafted with breathable knit uppers and responsive cushioned soles built for city miles.',
   '/images/collections/shoes1.jpg', '7,8,9,10,11,12', 32, true),
  ('urban-drift-sneakers', 'Urban Drift Sneakers', 'shoes', 109.50,
   'Low-profile court sneakers finished with soft suede accents and durable rubber outsoles for versatile daily styling.',
   '/images/collections/shoes2.jpg', '7,8,9,10,11,12', 20, true),
  ('heritage-street-low', 'Heritage Street Low', 'shoes', 94.00,
   'Crisp silhouette inspired by vintage track footwear, engineered with padded collars and arch support.',
   '/images/shoes/shoes01.jpeg', '7,8,9,10,11', 18, false),
  ('stride-flex-pro', 'Stride Flex Pro', 'shoes', 124.00,
   'Performance knit trainers offering secure lockdown and high-rebound foam cushioning from morning workouts to evening errands.',
   '/images/shoes/shoes02.jpeg', '8,9,10,11,12', 15, false),
  ('aero-canvas-step', 'Aero Canvas Step', 'shoes', 74.99,
   'Easy slip-on comfort paired with rugged canvas overlays that break in effortlessly with every wear.',
   '/images/shoes/shoes03.jpeg', '7,8,9,10,11', 28, false),
  ('monolith-court-leather', 'Monolith Court Leather', 'shoes', 138.00,
   'Full-grain leather upper with minimal branding and tonal stitching — a timeless staple for any wardrobe.',
   '/images/shoes/shoes04.jpeg', '8,9,10,11,12', 12, false),
  ('everyday-essential-tee', 'Everyday Essential Tee', 't-shirts', 34.00,
   'Heavyweight combed organic cotton tee cut in a relaxed boxy drape with reinforced ribbed collar.',
   '/images/collections/tshirt.jpg', 'XS,S,M,L,XL', 50, true),
  ('peace-edition-tee-pack', 'Peace Edition Tee Pack', 't-shirts', 79.00,
   'Curated trio of garment-dyed crewnecks in muted earth and mono tones designed to layer cleanly year-round.',
   '/images/collections/tshirts.jpg', 'S,M,L,XL', 30, true),
  ('atelier-oxford-set', 'Atelier Oxford Set', 'pant-shirts', 118.00,
   'Tailored cotton oxford shirt paired with straight-leg chinos for effortless smart-casual versatility.',
   '/images/collections/pantshirt.jpg', 'S,M,L,XL', 22, true),
  ('linen-weekend-shirt', 'Linen Weekend Shirt', 'pant-shirts', 68.50,
   'Breathable European linen blend button-down with mother-of-pearl buttons and a softly structured collar.',
   '/images/brand/shirt2.jpg', 'XS,S,M,L,XL', 26, false),
  ('minimalist-studio-tote', 'Minimalist Studio Tote', 'bags', 64.00,
   'Structured everyday carryall sized for laptops, notebooks, and daily essentials with internal organizer pockets.',
   '/images/brand/bags.jpg', 'One Size', 19, true),
  ('classic-crossbody-bag', 'Classic Crossbody Bag', 'bags', 54.00,
   'Compact silhouette crafted in matte vegan leather with adjustable strap and brushed metal hardware.',
   '/images/brand/bags2.jpg', 'One Size', 24, false)
ON CONFLICT (slug) DO NOTHING;

-- 3. Coupons
INSERT INTO public.coupons (code, discount_type, discount_value, min_order_amount, active)
VALUES
  ('WELCOME10', 'percent', 10.00, 0.00, true),
  ('PEACE20', 'fixed', 20.00, 100.00, true),
  ('FREESHIP', 'shipping', 0.00, 0.00, true)
ON CONFLICT (code) DO NOTHING;

-- 4. Newstand Posts
INSERT INTO public.posts (slug, title, excerpt, content, image_url, published_at)
VALUES
  ('introducing-the-peace-collection',
   'Introducing The Peace Autumn Collection',
   'Minimal silhouettes, heavyweight organic fabrics, and everyday footwear crafted to last beyond a single season.',
   'Our latest collection brings together clean tailoring and comfortable street footwear. Every piece starts with breathable natural fibers, balanced proportions, and durable stitching designed to age gracefully through daily wear.',
   '/images/brand/cloths.jpg', '2026-10-15T10:00:00Z'),
  ('behind-our-footwear-line',
   'Behind Our Footwear Line: Comfort First',
   'A closer look at the knit uppers, cushioned midsoles, and court-inspired profiles powering our shoe collection.',
   'Good footwear should never force a choice between silhouette and support. We tested dozens of outsole compounds and heel geometries to deliver sneakers that feel broken-in right out of the box.',
   '/images/brand/shoesman.jpg', '2026-11-02T10:00:00Z'),
  ('seasonal-archive-highlights',
   'Seasonal Highlights & Wardrobe Staples',
   'How to pair our heavyweight tees, tailored shirts, and carryall bags for effortless transitions.',
   'A thoughtful wardrobe relies on versatile anchors. Start with crisp mono-toned tees, layer with relaxed oxford shirts, and finish with classic sneakers and structured everyday bags.',
   '/images/brand/bags2.jpg', '2026-11-28T10:00:00Z')
ON CONFLICT (slug) DO NOTHING;

-- 5. Default Address & Reviews
INSERT INTO public.addresses (user_id, label, full_name, street, city, postal_code, country, phone, is_default)
SELECT u.id, 'Home', 'Demo User', '420 Peace Avenue, Apt 4B', 'Portland', '97205', 'United States', '+1-555-0100', true
FROM public.users u
WHERE u.email = 'demo@worldpeace.shop'
  AND NOT EXISTS (
    SELECT 1 FROM public.addresses a
    WHERE a.user_id = u.id AND a.street = '420 Peace Avenue, Apt 4B'
  );

INSERT INTO public.reviews (product_id, user_id, author_name, rating, title, comment)
SELECT p.id, u.id, u.name, 5, 'All-day comfort',
  'Wore these straight out of the box for a full day walking downtown. Cushioning feels great and the knit breathes well.'
FROM public.products p
JOIN public.users u ON u.email = 'demo@worldpeace.shop'
WHERE p.slug = 'classic-runner-shoes'
ON CONFLICT (user_id, product_id) DO NOTHING;

INSERT INTO public.reviews (product_id, user_id, author_name, rating, title, comment)
SELECT p.id, u.id, u.name, 5, 'Heavyweight drape is spot on',
  'Thick soft cotton that holds its collar shape after multiple washes. Already ordered two more colors.'
FROM public.products p
JOIN public.users u ON u.email = 'demo@worldpeace.shop'
WHERE p.slug = 'everyday-essential-tee'
ON CONFLICT (user_id, product_id) DO NOTHING;

INSERT INTO public.reviews (product_id, user_id, author_name, rating, title, comment)
SELECT p.id, u.id, 'Alex (Verified Buyer)', 4, 'Clean everyday runner',
  'True to size and super versatile with chinos or shorts. Minimalist branding looks sharp.'
FROM public.products p
JOIN public.users u ON u.email = 'admin@worldpeace.shop'
WHERE p.slug = 'classic-runner-shoes'
ON CONFLICT (user_id, product_id) DO NOTHING;

COMMIT;
