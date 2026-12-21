-- Seed catalog products (12 items across shoes, t-shirts, pant-shirts, and bags)

INSERT INTO public.products (slug, title, category, price, description, image_url, sizes, stock, featured)
VALUES
  (
    'classic-runner-shoes',
    'Classic Runner Shoes',
    'shoes',
    89.99,
    'Lightweight everyday runners crafted with breathable knit uppers and responsive cushioned soles built for city miles.',
    '/images/collections/shoes1.jpg',
    '7,8,9,10,11,12',
    32,
    true
  ),
  (
    'urban-drift-sneakers',
    'Urban Drift Sneakers',
    'shoes',
    109.50,
    'Low-profile court sneakers finished with soft suede accents and durable rubber outsoles for versatile daily styling.',
    '/images/collections/shoes2.jpg',
    '7,8,9,10,11,12',
    20,
    true
  ),
  (
    'heritage-street-low',
    'Heritage Street Low',
    'shoes',
    94.00,
    'Crisp silhouette inspired by vintage track footwear, engineered with padded collars and arch support.',
    '/images/shoes/shoes01.jpeg',
    '7,8,9,10,11',
    18,
    false
  ),
  (
    'stride-flex-pro',
    'Stride Flex Pro',
    'shoes',
    124.00,
    'Performance knit trainers offering secure lockdown and high-rebound foam cushioning from morning workouts to evening errands.',
    '/images/shoes/shoes02.jpeg',
    '8,9,10,11,12',
    15,
    false
  ),
  (
    'aero-canvas-step',
    'Aero Canvas Step',
    'shoes',
    74.99,
    'Easy slip-on comfort paired with rugged canvas overlays that break in effortlessly with every wear.',
    '/images/shoes/shoes03.jpeg',
    '7,8,9,10,11',
    28,
    false
  ),
  (
    'monolith-court-leather',
    'Monolith Court Leather',
    'shoes',
    138.00,
    'Full-grain leather upper with minimal branding and tonal stitching — a timeless staple for any wardrobe.',
    '/images/shoes/shoes04.jpeg',
    '8,9,10,11,12',
    12,
    false
  ),
  (
    'everyday-essential-tee',
    'Everyday Essential Tee',
    't-shirts',
    34.00,
    'Heavyweight combed organic cotton tee cut in a relaxed boxy drape with reinforced ribbed collar.',
    '/images/collections/tshirt.jpg',
    'XS,S,M,L,XL',
    50,
    true
  ),
  (
    'peace-edition-tee-pack',
    'Peace Edition Tee Pack',
    't-shirts',
    79.00,
    'Curated trio of garment-dyed crewnecks in muted earth and mono tones designed to layer cleanly year-round.',
    '/images/collections/tshirts.jpg',
    'S,M,L,XL',
    30,
    true
  ),
  (
    'atelier-oxford-set',
    'Atelier Oxford Set',
    'pant-shirts',
    118.00,
    'Tailored cotton oxford shirt paired with straight-leg chinos for effortless smart-casual versatility.',
    '/images/collections/pantshirt.jpg',
    'S,M,L,XL',
    22,
    true
  ),
  (
    'linen-weekend-shirt',
    'Linen Weekend Shirt',
    'pant-shirts',
    68.50,
    'Breathable European linen blend button-down with mother-of-pearl buttons and a softly structured collar.',
    '/images/brand/shirt2.jpg',
    'XS,S,M,L,XL',
    26,
    false
  ),
  (
    'minimalist-studio-tote',
    'Minimalist Studio Tote',
    'bags',
    64.00,
    'Structured everyday carryall sized for laptops, notebooks, and daily essentials with internal organizer pockets.',
    '/images/brand/bags.jpg',
    'One Size',
    19,
    true
  ),
  (
    'classic-crossbody-bag',
    'Classic Crossbody Bag',
    'bags',
    54.00,
    'Compact silhouette crafted in matte vegan leather with adjustable strap and brushed metal hardware.',
    '/images/brand/bags2.jpg',
    'One Size',
    24,
    false
  )
ON CONFLICT (slug) DO NOTHING;
