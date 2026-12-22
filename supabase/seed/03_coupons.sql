-- Seed promotional coupon codes

INSERT INTO public.coupons (code, discount_type, discount_value, min_order_amount, active)
VALUES
  ('WELCOME10', 'percent', 10.00, 0.00, true),
  ('PEACE20', 'fixed', 20.00, 100.00, true),
  ('FREESHIP', 'shipping', 0.00, 0.00, true)
ON CONFLICT (code) DO NOTHING;
