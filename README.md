# Macyans Christmas Lucky Draw

A Next.js and Supabase coupon and prize-wheel demo. No actual payments, deliveries or awards are made.

[Open the GitHub Pages demo](https://sajinct.github.io/macyans-lucky-draw/)

## Install and update

On mobile, open the menu and choose **Install app**. The footer has the same control. In iOS Safari, use Share, then Add to Home Screen. Use an ordinary browser window rather than private browsing.

The footer shows the package version with the GitHub Actions run and attempt numbers. Each deployment rebuilds the service worker from the exported home page and its assets. It checks on launch, resume, reconnect and every 15 minutes while the draw is open. An update refreshes the public draw after dialogs close and the spin and form are idle. Admin pages refresh on the next visit.

Offline mode shows a static preview after the first successful online visit. Live prices, coupon claims, spins and admin operations require connectivity. Only public static resources are cached. The worker ignores API calls, admin navigation, and all POST requests.

Run `node scripts/test-pwa.mjs` after `npm run build:pages` with Chrome installed. The test checks installability, mobile layouts, an offline launch, cache boundaries and a simulated update. Use `LIVE=1` to test the deployed site without simulating a release.

## Public demo

The static export uses a public Supabase Edge Function. It supports loading a demo wallet, claiming sample coupons, spinning once per coupon and unlocking a bonus after five coupons. The draw does not collect buyer names, phone numbers or payment details. A random wallet identifier lives in browser storage. Clearing site data removes access. Use this only for sample draws.

The function only invokes a restricted demo RPC. It reads the configured prizes and price and stores sample coupons in a separate table. Demo activity does not affect seller quotas or sales. The database enforces a 50-coupon wallet cap and a global rolling 24-hour limit of 5,000 entries. The Edge Function uses the runtime's server credentials. The browser uses only the Supabase publishable key for authentication.

## Admin dashboard

[Open Admin](https://sajinct.github.io/macyans-lucky-draw/admin/) and sign in with your Supabase email and password. Use **Forgot password?** to request a reset link and open it in the same browser profile. Sessions are kept in memory and end on reload or sign-out. Only the temporary PKCE verifier is stored between tabs. Configure SMTP in Supabase for email delivery to addresses outside the project team.

The macyans-admin Edge Function checks the Supabase user and server-controlled `app_metadata.macyans_admin` on every request. A signed-in user without that boolean flag is denied. For the first verified owner set both `macyans_admin` and `macyans_owner` to true in app metadata via the trusted Auth Admin API. The login form does not register users. Admins can update the price and prize labels, see aggregate demo activity and manage local checkout sellers and records.

The **Users** tab supports finding, creating, editing and deleting accounts and changing passwords. Admins can manage regular users. Only the protected owner can grant admin rights or manage other admins. Nobody can delete their own account or demote the owner through this dashboard. New accounts are confirmed immediately without sending an invitation. Verify addresses before granting access. Never use a real password in issue reports or test scripts.

For production, host the admin on a dedicated secure origin. GitHub Pages serves this demo only. Password requests go directly to Supabase over HTTPS.

## Development

Use Node 22 or newer and run `npm ci`.

- `npm run build` builds the full Next.js app.
- `npm run preview` runs the full build locally with disposable PostgreSQL storage via PGlite.
- `npm test` exercises the full build in Chrome with a temporary database.
- `npm run test:demo` tests the isolated public draw SQL and access controls.

## Local administration

For persistent storage, create a Supabase project and apply all migrations in order with the Supabase CLI. Copy .env.example to .env.local. Set SUPABASE_URL and SUPABASE_SECRET_KEY for the server. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the browser. Allow the exact admin callback URL in Supabase Auth, including the trailing slash. Run `npm run dev -- -H 127.0.0.1` or `npm start -- -H 127.0.0.1` after building.

The local admin panel manages prices, prize labels, seller quotas and sales. Only the isolated PGlite preview uses ADMIN_PASSWORD. The connected app requires Supabase Auth. Do not expose that server publicly. Real sales would require authenticated accounts, verified payments, abuse controls, inventory, fulfillment and a review of draw rules.

## Pages deployment

Deploy the demo function from the linked Supabase project with `supabase functions deploy macyans-demo --no-verify-jwt`. The function intentionally accepts anonymous demo requests. Set the allowed origin in its source to your Pages origin if forking. The database RPC itself is restricted to the service role.

Deploy `supabase functions deploy macyans-admin --no-verify-jwt` as well. It performs its own access-token verification with Supabase Auth. Configure the trusted origins for your deployment and add the exact Pages admin URL to Auth redirect URLs.

Set the GitHub Actions variable NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to the browser publishable key. Set NEXT_PUBLIC_DEMO_URL to the public function URL ending in /functions/v1/macyans-demo. Enable GitHub Actions as the Pages source. The workflow exports the frontend from an isolated directory and publishes only .pages/out. To build it locally, set both environment variables and run `npm run build:pages`. NEXT_PUBLIC_BASE_PATH defaults to /macyans-lucky-draw.

Never place passwords, secret keys or session tokens in public variables or static files.
