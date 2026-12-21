-- Demo users (password hashes match Node crypto.scryptSync salt:hex format in lib/auth.ts)
-- demo@worldpeace.shop  / password123 (role: customer)
-- admin@worldpeace.shop / admin123    (role: admin)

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
