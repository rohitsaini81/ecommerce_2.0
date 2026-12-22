# Project setup handbook

This handbook covers local development for the World Peace storefront. The app uses Next.js 16, React, TypeScript, PostgreSQL, Drizzle ORM, and Razorpay for test payments.

## Requirements

- Bun 1.4.5 (the version recorded in `package.json`)
- Node.js compatible with the installed Next.js version
- PostgreSQL database available to the app
- Razorpay Test Mode keys for checkout testing

## Install and configure

1. Install the locked dependencies:

   ```bash
   bun install --frozen-lockfile
   ```

2. Create `.env` from `.env.example` if it does not already exist. Keep any existing database URL and credentials; never commit `.env`.

3. Set these values in `.env`:

   | Variable | Purpose |
   | --- | --- |
   | `DATABASE_URL` | PostgreSQL connection string |
   | `RAZORPAY_KEY_ID` | Server-side Razorpay Test Mode key ID |
   | `RAZORPAY_KEY_SECRET` | Server-side Razorpay API secret |
   | `NEXT_PUBLIC_RAZORPAY_KEY_ID` | Browser key ID; must match `RAZORPAY_KEY_ID` |
   | `RAZORPAY_WEBHOOK_SECRET` | Secret configured for the Razorpay webhook |
   | `APP_URL` | Exact origin used in the browser, such as `http://localhost:3000` |
   | `COOKIE_SECURE` | Set to `true` for HTTPS deployments; keep `false` for local HTTP |

   Leave payment values blank to disable payment creation during development. Never expose either secret through a `NEXT_PUBLIC_` variable. Restart the development server after changing environment values.

## Database setup

Use exactly one schema workflow for a database.

### New database with Drizzle migrations

Set `DATABASE_URL`, then apply the checked-in migrations:

```bash
bun run db:migrate
```

Optionally load development sample data:

```bash
bun run db:seed
```

The seed script inserts sample products, posts, coupons, and demo accounts. Use a development database only.

### Existing database or direct schema sync

For a database already initialized outside Drizzle migration history, review the schema and use:

```bash
bun run db:push
```

Drizzle may ask to truncate data when it cannot safely infer a constraint change. Do not accept a truncate prompt on a database whose records must be preserved. In that case, stop and apply a reviewed SQL migration that preserves the data. A database created with `db:push` needs migration history baselined before switching to `db:migrate`; otherwise Drizzle can try to rerun the initial schema migration.

The project also has Supabase SQL under `supabase/`. Those scripts are an alternative initialization path. Do not run the Supabase initial schema and Drizzle initial migration against the same database.

## Run the app

Start the local Next.js development server:

```bash
bun run dev
```

Open `http://localhost:3000`, register or use the development account from the seed, add an item to the cart, and continue to checkout.

## Razorpay Test Mode and webhooks

Create API keys with Test Mode selected in Razorpay. Set the same key ID in `RAZORPAY_KEY_ID` and `NEXT_PUBLIC_RAZORPAY_KEY_ID`. The API secret and webhook secret are separate values.

For webhook testing, expose the local app through an HTTPS tunnel and configure its `/api/webhook/payment` URL in Razorpay Test Mode. Subscribe to `payment.captured`, `payment.failed`, `payment.authorized`, and `order.paid`. Set the dashboard webhook secret to `RAZORPAY_WEBHOOK_SECRET`. Update `APP_URL` to the browser origin used for checkout. The webhook URL listed in `.env.example` is documentation only; the app does not register it with Razorpay.

The app confirms an order only after a captured payment is verified. An authorized payment is not paid yet. If the payment screen reports an error, check the order status before retrying; do not assume a provider timeout means the payment failed.

## Common commands

| Command | Purpose |
| --- | --- |
| `bun run db:generate` | Generate a migration from Drizzle schema changes |
| `bun run db:migrate` | Apply checked-in Drizzle migrations |
| `bun run db:push` | Push the current Drizzle schema directly to the database |
| `bun run db:seed` | Insert development sample data |
| `bun run db:studio` | Open Drizzle Studio |
| `bun run lint` | Run ESLint |
| `bun run typecheck` | Run TypeScript checks |
| `bun run test` | Run the unit tests |
| `bun run build` | Build the production app |

## Troubleshooting

- **Payment configuration is unavailable:** check that both Razorpay key IDs are present and identical, and that `RAZORPAY_KEY_SECRET` is set. Restart the server after editing `.env` and rebuild if the public key changed in a production build.
- **Unable to process payment:** check the server logs and database schema. Confirm migrations are applied, then check the order status before trying again.
- **Invalid origin:** make `APP_URL` match the exact browser origin, including the correct scheme and port.
- **Webhook signature failure:** confirm the webhook secret matches the Razorpay dashboard setting and that the proxy forwards the original request body unchanged.
- **Migration history conflict:** do not rerun the initial migration over tables created by `db:push` or Supabase SQL. Baseline the existing schema before using `db:migrate`.

For payment operations and reconciliation procedures, see the project [README](README.md#reconciliation-and-operations).
