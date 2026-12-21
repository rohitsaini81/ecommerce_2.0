# World Peace storefront

Next.js 16.5.3 App Router, React, Redux, PostgreSQL and Drizzle. Authentication uses HTTP-only database sessions. New purchases use Razorpay and **INR**: existing catalog numbers are rupee amounts, not exchange-rate conversions. Historical orders retain USD.

## Local setup

1. Install the locked dependencies with `bun install --frozen-lockfile`.
2. Copy the values from `.env.example` into your existing `.env` without overwriting your database configuration.
3. Set `DATABASE_URL` to a development PostgreSQL database. Apply migrations with `npm run db:migrate`. Existing databases created with `db:push` or the separate Supabase SQL scripts need their migration history baselined before using Drizzle migrate; do not blindly run the initial migration over existing tables.
4. Optionally seed a **disposable development database** with `npm run db:seed`.
5. Run `npm run dev`, sign in, add products to the cart, and proceed to checkout.

The payment migration is `drizzle/0001_open_havok.sql`. It adds currency, timestamps and a checkout key to orders, plus `payments` and `payment_events`. It does not relabel old orders or mark them paid. Payment records enforce unique internal order, provider order, provider payment and active customer IDs; event IDs are primary keys. Apply this migration before starting the updated application. Do not run both the Drizzle and Supabase initial schema scripts against the same database.

## Razorpay Test Mode

Create API keys in the Razorpay Dashboard with **Test Mode selected**:

```dotenv
RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
RAZORPAY_WEBHOOK_SECRET=
NEXT_PUBLIC_RAZORPAY_KEY_ID=
APP_URL=http://localhost:3000
RAZORPAY_WEBHOOK_URL=https://causal-epic-stubble.ngrok-free.dev/api/webhook/payment
```

Use the same Test Mode key ID for both key-ID variables. The API secret and independently chosen webhook secret must stay server-only. Never prefix secrets with `NEXT_PUBLIC_`, commit `.env`, or paste secrets into logs. Blank values intentionally disable payment creation. Restart development after configuration changes; rebuild when changing the public key ID.

Configure automatic capture in Razorpay. An `authorized` payment is **not** considered paid. The app confirms orders only after a trusted captured payment matches the stored provider order, currency and amount. Payment options are provided by Razorpay Checkout; no card data is collected or stored by this app.

See [Razorpay standard integration](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/) and [payment capture settings](https://razorpay.com/docs/payments/payments/capture-settings/).

## Development webhook

Forward your development server to the supplied ngrok hostname and configure this URL in Razorpay Test Mode → Webhooks:

`https://causal-epic-stubble.ngrok-free.dev/api/webhook/payment`

Subscribe to `payment.captured`, `payment.failed`, `payment.authorized`, and `order.paid`. Set the webhook secret to the same value as `RAZORPAY_WEBHOOK_SECRET`. The endpoint needs no session cookie and verifies the raw request bytes using `x-razorpay-signature`. `x-razorpay-event-id` is required for durable deduplication. Invalid signatures are rejected before parsing or changing the database. Other verified event types are acknowledged without changing payment state.

`RAZORPAY_WEBHOOK_URL` documents the Dashboard destination; it does not register or change a Dashboard webhook automatically. When the tunnel changes, update it and the Dashboard URL. Set `APP_URL` to the browser's exact origin (localhost if browsing locally, the tunnel origin if browsing through the tunnel). Browser payment POSTs enforce that origin.

Verify delivery in the Dashboard. Razorpay restricts some tunnel domains; if the supplied hostname is rejected, configure an accepted public staging hostname. See [webhook validation and testing](https://razorpay.com/docs/webhooks/validate-test/). Keep the original secret available while old signed deliveries are being retried; this implementation uses one configured secret at a time.

## Flow and API

| Endpoint | Purpose |
| --- | --- |
| `POST /api/orders` | Authenticate; validate the persisted cart, sizes, stock, coupon and database prices; reserve inventory; create/reuse a pending order. Body: shipping fields, optional `couponCode`, UUID `idempotencyKey`. Frontend prices, user IDs and status are ignored. |
| `POST /api/payments/:internalOrderId` | Owner-only; create/reuse the Razorpay order, return public checkout options. |
| `POST /api/payments/verify` | Owner-only; validate callback signature using the **stored** Razorpay order ID, fetch payment from Razorpay and reconcile. Body: `orderId`, `razorpay_order_id`, `razorpay_payment_id`, `razorpay_signature`. |
| `GET /api/payments/:internalOrderId` | Owner-only; reconcile with Razorpay and return payment/order status and retry eligibility. Never cached. |
| `POST /api/webhook/payment` | Signed independent reconciliation. Receipt insertion and payment changes commit in the same transaction. |
| `GET /api/orders`, `GET /api/orders/:id` | Existing authenticated order history/detail. |

Errors preserve `{ error: string, code: string }` on payment endpoints, with 400 for invalid input/signatures, 401 for no session, 403 for origin rejection, 404 for inaccessible payment orders, 409 for conflicts and 5xx for provider/processing failures. Webhook processing failures return non-2xx so delivery can retry. Logs contain error codes, not webhook payloads, signatures or secrets.

A pending order contains immutable price/shipping snapshots. Its cart rows move into the order; later additions remain in the cart. One active checkout per customer plus a durable request key prevents duplicate internal orders across tabs/retries. Failed/closed checkouts can reuse their Razorpay order. The order page displays the final amount before opening the official `https://checkout.razorpay.com/v1/checkout.js` checkout.

Stock is reserved for 30 minutes. Paid orders retain that reservation as their stock deduction. Expiration releases it once. A capture arriving **after stock was released** is recorded as captured with order status `payment_review`; it never initiates fulfillment. Support must investigate and arrange any refund. Captured state cannot be downgraded by delayed failed/authorized events. The app does not automatically issue refunds; cancellation of Razorpay orders is routed to support instead of incorrectly changing paid state. Historical demo-order cancellation remains available. Admin transitions cannot turn pending/expired/review orders into fulfilled orders or silently cancel Razorpay payments.

## Reconciliation and operations

Run `npm run payments:reconcile` every minute using your deployment scheduler, with server environment access. It fetches outstanding provider payments, then releases expired reservations. Serialize scheduled runs to avoid unnecessary provider calls. Monitor failures, old `creating` payments and `payment_review` orders. For large volumes, batch/paginate this operational sweep and archive resolved records according to your retention policy.

Provider order creation has no assumed idempotency guarantee. After a timeout, crash or ambiguous provider response, the local state stays `creating` and another create request is blocked. Find the order with receipt `wp_<internalOrderId>` in the Razorpay Dashboard. Bind it safely and reconcile using:

```bash
npm run payments:reconcile -- INTERNAL_ORDER_ID RAZORPAY_ORDER_ID
```

The command fetches that provider order and checks its receipt, amount and currency before binding. If no provider order exists, let the local reservation expire and start a new order. Do not manually reset an ambiguous creation to retry without resolving whether the provider accepted it. Unknown-order webhooks remain unacknowledged until a matching provider order is bound, allowing delivery retries.

## Tests

```bash
npm run lint
npm run typecheck
npm test
# Dedicated disposable database only; the runner refuses a different database name.
TEST_DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/razorpay_test npm run test:payments:integration
npm run build
# Run after the integration suite and build; starts the built app on port 3307.
TEST_DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/razorpay_test npm run test:payments:http
```

The integration suite applies Drizzle migrations to the dedicated test database and leaves uniquely named fixtures there for inspection. It uses real PostgreSQL transactions and a stubbed provider transport **only inside tests**. The application has no mock success path. Unit tests check signatures and payment matching; database tests cover competing requests, stock rollback, replay, expiration, late capture, provider timeouts and polling recovery.

Complete this Dashboard/browser checklist using [Razorpay's Test Mode payment details](https://razorpay.com/docs/payments/payment-gateway/web-integration/standard/integration-steps/). Automated transport tests do not substitute for this check:

| Scenario | Expected result |
| --- | --- |
| Successful test payment | Server sees captured payment, order confirmed, one stock deduction. |
| Failed test payment | Order remains pending, retry uses the same provider order. |
| Close Checkout | No success message; order page permits retry while reservation is active. |
| Invalid callback signature | HTTP 400; no paid transition. |
| Invalid webhook signature | HTTP 400; no event receipt or order mutation. |
| Duplicate event / repeated delivery | HTTP 200 duplicate acknowledgment; no second fulfillment. |
| Delayed failed/authorized event after capture | Captured state unchanged. |
| Callback while webhook delayed | Server fetch confirms capture without waiting for webhook. |
| Webhook while callback absent | Order confirmed by webhook; page status reflects it. |
| Amount/currency/order mismatch | Conflict; transaction rolls back, no paid transition. |
| Late capture after reservation expiry | `payment_review`, no fulfillment; support refund review. |
| Double click / two tabs | One active internal order and one provider order. |
| Provider creation timeout | Retry blocked until reconciliation; no duplicate provider creation. |

## Deployment and troubleshooting

Use a Node.js runtime, HTTPS, durable PostgreSQL and server-side secrets. Apply the migration, configure `APP_URL`, set `COOKIE_SECURE=true`, rebuild with the matching public key, register the deployment webhook, and schedule reconciliation before accepting payments. Keep test and live keys, databases and webhook secrets separate. Switching to production keys and deploying require explicit approval; this task does neither.

- **Configuration unavailable:** missing keys, mismatched public/server key IDs, or stale build. Set both IDs identically and rebuild.
- **Invalid origin:** `APP_URL` differs from the browser's origin. Configure the canonical public origin through your reverse proxy.
- **Authorized indefinitely:** check automatic capture settings and Dashboard status; do not retry a payment that is awaiting capture.
- **Webhook signature failure:** verify webhook secret and ensure proxies preserve the exact raw body. API secret and webhook secret are different.
- **Creation awaiting reconciliation:** use the receipt-based recovery command above; do not create a second provider order blindly.
- **Empty cart after closing checkout:** items moved to a pending order. Resume it through Profile → Order History.
- **Expired / payment review:** stock was released. A late capture needs support review and any refund through Razorpay.
- **Provider rejects amount/currency:** catalog is INR; check account configuration and minimum charge. Zero-total checkout is intentionally rejected.
- **Database table/column missing:** apply the payment migration to the same database configured in the runtime.
