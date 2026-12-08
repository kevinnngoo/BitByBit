# BitByBit

**Become a better developer, five minutes at a time.**

A daily learning habit app for developers: five-question challenges in Java, Python, JavaScript or SQL
with real explanations, a learning path of short lessons, flexible minimum/full goals, schedule-aware
streaks, and a pixel Bit Calendar. Installs on phones as an app.

Works with no backend (guest mode, data in the browser). Accounts and cloud sync turn on when
Supabase env vars are set. See `docs/ROADMAP.md`.

## Getting started
Requirements: Node 22+, npm. Optional: JDK 17+ and python3 to verify questions.

```bash
npm install
npm run dev            # http://localhost:3000
```

## Scripts
| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run check` | Typecheck, lint, unit tests, production build |
| `npm test` | Unit tests (Vitest) |
| `npm run verify:questions` | Run every question check: Java (`javac`/`java`), Python (`python3`), JavaScript (Node), SQL (PostgreSQL via PGlite), plus the SQL migration tests |
| `npm run build && npm run test:e2e` | End-to-end tests (Playwright). Run `npx playwright install chromium` first, or set `PW_CHANNEL=chrome` (or `PW_EXECUTABLE_PATH=/path/to/chrome`) |

## Enabling accounts (Supabase)
1. Create a Supabase project (the free tier is enough for a beta).
2. Run `supabase/migrations/*.sql` in the SQL editor (or `supabase db push`).
3. Auth → URL configuration: set the Site URL and add `https://<your-domain>/auth/callback`
   (and `http://localhost:3000/auth/callback` for development). Enable Email (magic link).
4. Copy `.env.example` to `.env.local` and set `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
5. Before inviting real users, configure custom SMTP in Supabase (the built-in sender is heavily rate limited).

## Enabling payments (Stripe, test mode first)
Pro is $4.99/month or $39.99/year. Until payments are enabled, every Pro feature is free ("early access").
Payments need the server build (`npm run build`, e.g. on Vercel); the static export has no API routes.
1. Set up accounts first (above), and apply `supabase/migrations/20261204000000_entitlements.sql`.
2. In the Stripe dashboard, **in test mode**: create a product "BitByBit Pro" with two recurring prices
   ($4.99 monthly, $39.99 yearly) and turn on the customer portal (Settings → Billing → Customer portal).
3. Add a webhook endpoint `https://<your-domain>/api/billing/webhook` for: `checkout.session.completed`,
   `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`,
   `customer.subscription.paused`, `customer.subscription.resumed`.
   Locally: `stripe listen --forward-to localhost:3000/api/billing/webhook`.
4. Set `STRIPE_SECRET_KEY` (sk_test_…), `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_MONTHLY`, `STRIPE_PRICE_YEARLY`,
   `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SITE_URL`, then `NEXT_PUBLIC_BILLING_ENABLED=1` (see `.env.example`).
5. Test with card `4242 4242 4242 4242`. Switching to live keys is a business decision: do it only once you're ready
   (refund policy in /terms, tax settings in Stripe, legal review).

How it works: `/api/billing/checkout` verifies the Supabase session server-side and creates a Checkout session;
the webhook re-fetches the subscription and upserts `entitlements` (users can read but never write their row);
the app reads it on sign-in and focus. Free-plan limits are enforced in the client (the app is local-first).

## Docs
- `CLAUDE.md`: working rules for AI-assisted development
- `docs/PRODUCT_VISION.md`, `docs/ROADMAP.md`, `docs/BACKLOG.md`, `docs/ARCHITECTURE.md`
- `CHANGELOG.md`

## Adding questions
Java: `src/content/java-questions*.ts` with `predict()`/`choice()`. Python, JavaScript, SQL:
`src/content/{python,js,sql}-questions.ts` with `predictPy`/`predictJs`/`predictSql`/`choiceIn` from
`src/content/helpers.ts`; the snippet shown is generated from exactly what's run. SQL questions declare their
tables, which are shown above the query and created before it runs. Run `npm run verify:questions` before committing.
