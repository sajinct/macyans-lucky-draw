# Macyans Christmas Lucky Draw

A Next.js and Supabase coupon and prize-wheel demo. No actual payments, deliveries or awards are made.

[Open the GitHub Pages demo](https://sajinct.github.io/macyans-lucky-draw/)

## Public demo

The static export uses a public Supabase Edge Function. It supports loading a demo wallet, claiming sample coupons, spinning once per coupon and unlocking a bonus after five coupons. There is no public admin login, name, phone number or payment form. A random wallet identifier lives in browser storage. Clearing site data removes access. Use this only for sample draws.

The function only invokes a restricted demo RPC. It reads the configured prizes and price and stores sample coupons in a separate table. Demo activity does not affect seller quotas or sales. The database enforces a 50-coupon wallet cap and a global rolling 24-hour limit of 5,000 entries. The Edge Function uses the runtime's server credentials. No database key is needed to build the static site.

## Development

Use Node 22 or newer and run `npm ci`.

- `npm run build` builds the full Next.js app.
- `npm run preview` runs the full build locally with disposable PostgreSQL storage via PGlite.
- `npm test` exercises the full build in Chrome with a temporary database.
- `npm run test:demo` tests the isolated public draw SQL and access controls.

## Local administration

For persistent storage, create a Supabase project and apply both migrations in order with the Supabase CLI. Copy .env.example to .env.local. Set SUPABASE_URL, SUPABASE_SECRET_KEY and a strong unique ADMIN_PASSWORD. Keep all three server settings outside version control. Run `npm run dev -- -H 127.0.0.1` or `npm start -- -H 127.0.0.1` after building.

The local admin panel manages prices, prize labels, seller quotas and sales. Its password-based login is for local development. Do not expose that server publicly. Real sales would require authenticated accounts, verified payments, abuse controls, inventory, fulfillment and a review of draw rules.

## Pages deployment

Deploy the demo function from the linked Supabase project with `supabase functions deploy macyans-demo --no-verify-jwt`. The function intentionally accepts anonymous demo requests. Set the allowed origin in its source to your Pages origin if forking. The database RPC itself is restricted to the service role.

Set the GitHub Actions repository variable NEXT_PUBLIC_DEMO_URL to the public function URL ending in /functions/v1/macyans-demo. Enable GitHub Actions as the Pages source. The workflow exports the frontend from an isolated directory and publishes only .pages/out. To build it locally, set the same environment variable and run `npm run build:pages`. NEXT_PUBLIC_BASE_PATH defaults to /macyans-lucky-draw.

Never place passwords, keys or tokens in public variables or static files.
