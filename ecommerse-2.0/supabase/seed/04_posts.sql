-- Seed Newstand editorial posts

INSERT INTO public.posts (slug, title, excerpt, content, image_url, published_at)
VALUES
  (
    'introducing-the-peace-collection',
    'Introducing The Peace Autumn Collection',
    'Minimal silhouettes, heavyweight organic fabrics, and everyday footwear crafted to last beyond a single season.',
    'Our latest collection brings together clean tailoring and comfortable street footwear. Every piece starts with breathable natural fibers, balanced proportions, and durable stitching designed to age gracefully through daily wear.',
    '/images/brand/cloths.jpg',
    '2026-10-15T10:00:00Z'
  ),
  (
    'behind-our-footwear-line',
    'Behind Our Footwear Line: Comfort First',
    'A closer look at the knit uppers, cushioned midsoles, and court-inspired profiles powering our shoe collection.',
    'Good footwear should never force a choice between silhouette and support. We tested dozens of outsole compounds and heel geometries to deliver sneakers that feel broken-in right out of the box.',
    '/images/brand/shoesman.jpg',
    '2026-11-02T10:00:00Z'
  ),
  (
    'seasonal-archive-highlights',
    'Seasonal Highlights & Wardrobe Staples',
    'How to pair our heavyweight tees, tailored shirts, and carryall bags for effortless transitions.',
    'A thoughtful wardrobe relies on versatile anchors. Start with crisp mono-toned tees, layer with relaxed oxford shirts, and finish with classic sneakers and structured everyday bags.',
    '/images/brand/bags2.jpg',
    '2026-11-28T10:00:00Z'
  )
ON CONFLICT (slug) DO NOTHING;
