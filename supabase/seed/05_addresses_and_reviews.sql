-- Seed default shipping address for demo customer and initial product reviews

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
