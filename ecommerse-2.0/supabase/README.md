# Supabase SQL Schema & Seed Files

This directory contains PostgreSQL/Supabase-compatible SQL matching all 12 Drizzle ORM models in [`db/schema.ts`](../db/schema.ts).

## Structure

- `migrations/0001_initial_schema.sql` — Creates all 12 tables, constraints, foreign keys, and indexes.
- `seed.sql` — Combined idempotent seed script (auto-detected by Supabase CLI on `supabase db reset`).
- `seed/` — Modular seed files for running individual sections in the Supabase SQL Editor:
  - `01_users.sql` — Demo customer & admin accounts
  - `02_products.sql` — 12 catalog products
  - `03_coupons.sql` — `WELCOME10`, `PEACE20`, `FREESHIP`
  - `04_posts.sql` — 3 Newstand editorial posts
  - `05_addresses_and_reviews.sql` — Default shipping address & 3 product reviews

## Running in Supabase

### Option 1: Supabase SQL Editor
1. Run `migrations/0001_initial_schema.sql`.
2. Run `seed.sql` (or run files in `seed/` in numeric order).

### Option 2: Supabase CLI
```bash
supabase db reset
```

### Option 3: `psql`
```bash
psql "$DATABASE_URL" -f supabase/migrations/0001_initial_schema.sql
psql "$DATABASE_URL" -f supabase/seed.sql
```

## Seeded Accounts
- **Customer:** `demo@worldpeace.shop` / `password123`
- **Admin:** `admin@worldpeace.shop` / `admin123`

*(Password hashes use the `salt:hex` `scrypt` format verified by `lib/auth.ts`.)*
