# Macyans Christmas Lucky Draw
Project handover for operators, developers and AI assistants  
23 December 2026   
Pages release v1.0.0+4.1 on branch main

**Current status.** Visitors can install the app, claim free coupons and spin for sample prizes. The ₹50 ticket price is illustrative. No payment is collected, no WhatsApp message is sent and no prize or cash is delivered.

[Open the draw](https://sajinct.github.io/macyans-lucky-draw/)   [Sign in to admin](https://sajinct.github.io/macyans-lucky-draw/admin/)   [Browse the repository](https://github.com/sajinct/macyans-lucky-draw)   [View the release run](https://github.com/sajinct/macyans-lucky-draw/actions/runs/51233519485)

### Choose where to work
| Environment | What happens to the data |
| --- | --- |
| GitHub Pages | Free claims persist in a separate Supabase demo table. The draw collects no buyer name or phone. Admin actions can change live settings and Auth accounts. |
| Connected Next.js | The local checkout stores names, phone numbers and tickets in the linked database. A simulated sale can consume seller quota. Use synthetic data in a test project. |
| Disposable preview | The checkout runs against PostgreSQL in memory through PGlite. Restarting clears its data. Start here for checkout rehearsals. |

### How the project evolved
Five local reference images guided the festive design, coupon flow, seller tools and wheel. The early Node and SQLite prototype gave way to Next.js and Supabase. There were no existing tickets to migrate. The public repository excludes the original references and legacy workspace.

- **c91d6ea** introduced the private draw routines and isolated Pages demo.
- **ba2b7da** added the first Supabase admin dashboard with passwordless login.
- **fe5c421** switched to email and password, added recovery and introduced user management. The original owner password was retained.
- **7b9c24c** shipped the installable app, offline preview and automatic updates.
- **f6cfcbb** fixed a test selector for an open dialog. It skipped deployment, so the published app still corresponds to 7b9c24c.

### Where to start
Operators can use the next two sections for the draw and account administration. Maintainers can follow the code map, local setup and release instructions. The last section includes open work and a restart prompt for an AI assistant.

## Running the draw
### Demonstrate the public flow
1. Open the [public draw](https://sajinct.github.io/macyans-lucky-draw/) in a normal browser window. Choose **Try Coupon** and claim 5 coupons. A single claim allows 1 to 20.
2. Open **My Coupons** and select an unused five-digit code. Spin once, then check the result in the wallet. The used coupon cannot be redeemed again.
3. Try the bonus wheel. Five issued coupons unlock one bonus per wallet. The visitor does not need to spin all five first.
4. Reopen the site in the same browser profile to confirm the wallet persists. Clearing site storage loses the wallet identifier. There is no account recovery for demo coupons.

The demo caps a wallet at 50 regular coupons. A rolling 24-hour guard checks 5,000 entries across the demo. A browser wallet is only a random identifier. These limits cannot establish a unique person or prevent all abuse.

### What the wheel shows
The default regular wheel has eight equal sectors. Four show a Royal Enfield Bullet 350, iPhone 15 Pro, Apple Watch and Wireless Earbuds. The remaining four show a ₹50 gift voucher. The bonus wheel has six equal sectors worth ₹10, ₹20, ₹50, ₹100, ₹500 and ₹1,000. All results are simulated.

### Rehearse the full checkout
Use the disposable preview described under Local setup. Create a seller with ID shop1 and a positive quota, then open [the local seller link](http://127.0.0.1:3000/?seller=shop1). Enter a fictional buyer name and a test ten-digit Indian mobile number beginning with 6 to 9. Complete the mock checkout and check the seller’s remaining allocation.

A direct purchase bypasses seller allocation. Each code is unique for that mobile number. The full checkout associates the draw with the browser’s draw cookie. Use the same wallet and mobile for five tickets to qualify for one bonus.

### Install or update the app
Choose **Install app** in the menu or footer. In iPhone Safari, use Share and then Add to Home Screen. Visit once online before trying an offline launch. The offline screen is a static preview. Prices, wallet operations, spins and administration need a connection.

The app checks for updates at launch, on resume, on reconnect and every 15 minutes. The draw waits for an idle form, closed dialogs and a finished spin before refreshing. Admin picks up changes on the next visit.

## Administration and access
### Sign in and recover access
Open [Admin](https://sajinct.github.io/macyans-lucky-draw/admin/) and use the email and password of an authorized Supabase account. The session stays in memory. Refreshing the page or signing out ends it. There is no public sign-up form.

For recovery, select **Forgot password?** and open the email link in the same browser profile that requested it. The app temporarily stores the verifier needed to finish the reset. If mail does not arrive, check spam, Supabase Auth logs, SMTP delivery and the exact redirect URL, including the final slash.

### Manage accounts in Users
| Role | Permissions |
| --- | --- |
| User | Can have an Auth account. Dashboard access is denied. |
| Admin | Can manage regular users, update settings, manage sellers and view activity. |
| Owner | Can also grant admin access and manage other admins. The dashboard protects the owner account. |

- **Add.** Verify the recipient’s address first. New accounts are confirmed immediately. No invitation is sent. Provide access through a private channel.
- **Edit.** Search for the account and check its role before saving. You can change your own name. You cannot change your own email or role here.
- **Change password.** Enter the current password for a self-service change. New passwords require at least 12 characters and at most 72 bytes.
- **Delete.** Confirm the exact email. Deletion is permanent. Self-deletion is blocked. Avoid testing this action with an operational account.

### Read and change operational data
**Prizes** changes the shared price and labels. Check both the public draw and checkout afterward. Prize images are separate static assets. **Sellers** sets allocations for the full checkout only. **Sales** searches the latest 1,000 checkout records. Interpret timestamps in UTC. Demo wallet, coupon, spin and bonus counts are separate from sales.

### Transfer access safely
Invite each maintainer to GitHub and Supabase with the access they need. Have the owner provision a separate dashboard account and verify sign-in. Keep passwords, CLI sessions, reset links, keys and buyer records out of handover files, chat and Git history. Account ownership must be coordinated privately.

## Architecture and security
The [source tree](https://github.com/sajinct/macyans-lucky-draw/tree/f6cfcbb) uses Next.js 16.5.3, React 19 and supabase-js 2.121.0. The [Supabase project](https://supabase.com/dashboard/project/ftbbcwnlnclicboaabed) has reference ftbbcwnlnclicboaabed. Its public URL is https://ftbbcwnlnclicboaabed.supabase.co. Project access requires a separate invitation.

### Follow a request
**Public draw.** app/page.jsx manages the wallet and app/Wheel.jsx animates the result. The browser sends its localStorage UUID as X-Demo-Wallet to the macyans-demo Edge Function. Only load, buy, spin and bonus are supported. The server selects the sector and PostgreSQL records redemption atomically. Check the stored result before diagnosing animation errors.

**Connected checkout.** app/api/route.js handles POST /api. It uses an HttpOnly draw cookie and server-only credentials. The database checks price, seller quota and coupon eligibility. GitHub Pages has no Next.js server route.

**Dashboard.** app/admin/page.jsx, Users.jsx and admin.css implement the hosted admin. Under supabase/functions, macyans-admin/index.ts validates each bearer token with Auth at /auth/v1/user. It requires a confirmed, non-anonymous account with app_metadata.macyans_admin set to true. The owner also has macyans_owner set to true. users.ts handles privileged account operations. Keep these flags in server-controlled app metadata.

### Database map
The three files in supabase/migrations run in timestamp order. The macyans schema has row-level security on all four tables. Only the service role can invoke the listed public routines. Browser roles have no direct draw access.

| Migration suffix | Tables and restricted database functions |
| --- | --- |
| 00100_draw.sql | settings, sellers and tickets support public.macyans_draw for the full checkout. |
| 00200_pages_demo.sql | demo_coupons isolates claims. public.macyans_demo reads shared settings and handles wallet operations. |
| 00300_demo_summary.sql | public.macyans_demo_summary returns aggregate demo activity for the dashboard. |

### Interface and offline files
app/layout.jsx and app/globals.css define the shared interface. public/ contains hero.webp, p0.webp through p3.webp, DM Sans, icons and manifest.webmanifest. Keep asset licenses intact. app/Pwa.jsx coordinates installation and updates. scripts/pwa.mjs builds sw.js from scripts/worker.js. The cache excludes admin navigation, API requests and POSTs.

## Local setup and tests
Install Node.js 22, Git and Chrome. Allow several GB of spare disk space. A previous low-space install left partial dependencies. Start with a fresh checkout and the committed lockfile. The following commands use PowerShell.

### Start a disposable checkout
```powershell
git clone https://github.com/sajinct/macyans-lucky-draw.git
cd macyans-lucky-draw
npm ci
npm run build
npm run preview
```
Open [the local site](http://127.0.0.1:3000/). preview.mjs runs the checkout with an in-memory database. Only this preview uses the older app/Admin.jsx password panel and ADMIN_PASSWORD or the local .admin-password file. Stop it with Ctrl+C before starting another server on port 3000.

### Connect to a test project
Copy .env.example to .env.local in a fresh clone. Fill in SUPABASE_URL and SUPABASE_SECRET_KEY for the server. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY for the browser. Treat everything prefixed NEXT_PUBLIC_ as public. Keep local files, database exports and CLI profiles out of Git.

Run `npm run dev -- -H 127.0.0.1` for development. For a production-style local run, rebuild with `npm run build` and use `npm start -- -H 127.0.0.1`. Keep the checkout on loopback. Allow the exact callback http://127.0.0.1:3000/admin/ in Supabase Auth for local recovery.

### Regression checks
| Command | What it covers |
| --- | --- |
| npm run test:demo | Demo SQL, wallet limits and access controls in an isolated database. |
| node --experimental-strip-types scripts/test-admin.mjs | Admin role and account-management rules. |
| npm test | Full checkout in Chrome with a temporary database on port 3128. Run after npm run build. |
| npm run build:pages | Static export using the shell variables listed in the release instructions. |
| node scripts/test-pwa.mjs | Mobile, installability, offline cache and simulated update after the Pages build. Set LIVE=1 for the deployed check without a simulated release. |

## Release and recovery
### Publish the website
[GitHub Actions](https://github.com/sajinct/macyans-lucky-draw/actions/workflows/pages.yml) runs .github/workflows/pages.yml on pushes to main or manual dispatch. Set Pages to deploy from Actions. Configure these two repository variables. For a local export, set them in the shell before running npm run build:pages.

- **NEXT_PUBLIC_DEMO_URL** equals the project URL followed by /functions/v1/macyans-demo.
- **NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY** contains only the browser publishable key.

The workflow runs npm ci, the demo SQL and admin tests, then scripts/pages.mjs exports selected files. It derives the project origin and uses NEXT_PUBLIC_BASE_PATH from the repository name. Only .pages/out is uploaded. Full browser tests run separately. Update package.json for a new semantic version. The suffix +4.1 means Actions run 4, attempt 1.

### Deploy Supabase changes separately
The existing project already has all three migrations. For an authorized change, use the Supabase CLI with the correct account. The original machine used a private profile. Check project access and migration history before writing.

```powershell
supabase login
supabase link --project-ref ftbbcwnlnclicboaabed
supabase migration list --remote
supabase db push --remote --dry-run
```
Review the proposed SQL, confirm a usable backup and test on a separate project first. Apply approved migrations with `supabase db push --remote`. Deploy only functions that changed. These commands target the linked project.

```powershell
supabase functions deploy macyans-demo --use-api --no-verify-jwt
supabase functions deploy macyans-admin --use-api --no-verify-jwt
```
The demo allows anonymous requests. Admin validates the token inside the function. Preserve that check when gateway JWT verification is disabled. CORS alone cannot authorize users. For a fork, update allowed origins in both functions, the Pages base path and the exact [hosted admin callback](https://sajinct.github.io/macyans-lucky-draw/admin/) in Auth.

### Verify and recover
Check the Actions result, footer version, public wallet and admin login. If a release fails, revert the affected frontend commit through Git and redeploy. For a function failure, deploy the last compatible revision. Correct schema issues with a reviewed forward migration. Never reset the linked database to fix a deployment.

## Verification and next steps
### Evidence at handover
The release work covered Chrome layouts at 320, 360, 390, 430 and 768 pixels. Browser checks covered installation eligibility, offline launch, reconnect and delaying updates during activity. A physical iPhone install remains unverified.

Temporary accounts were used to check user management and password changes, then removed. The recovery exchange was simulated. A complete reset using a delivered email still needs verification. These are historical checks. Run the regression suite again after changing the project.

### Common problems
| Symptom | First checks |
| --- | --- |
| Empty wallet | Confirm the same origin and browser profile. A new identifier cannot retrieve coupons from cleared storage. |
| Admin sign-in fails | Check email confirmation, admin metadata and the function’s Auth check. A reload also clears the session. |
| Claim fails | Check connectivity, wallet and global limits, the function URL, allowed origin and Supabase logs. Avoid retrying blindly after a timeout. |
| Old app version | Confirm the Actions run succeeded. Close dialogs and let the spin finish. Reopen online before clearing any site data. |

### Priorities before accepting payments
1. Test recovery with a controlled mailbox and configured SMTP. Verify installation on physical iOS and Android devices. Test a backup restore in isolation.
2. Review local draw rules, eligibility, privacy, prize terms and [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) before launch. Move commerce to suitable hosting and isolate admin on a secure origin.
3. Add verified buyer identity, abuse protection and payment confirmation from signed provider webhooks. Prevent duplicate ticket issuance on retries. Define inventory, odds, audit records, refunds, fulfillment and data retention before processing real transactions.

### Restart prompt for an AI assistant
Continue Macyans from the repository. Read README.md, compare HEAD with f6cfcbb and check the latest Pages run. Identify whether the task affects the free demo, full checkout or dashboard. Use disposable data first. Preserve server-side authorization, single redemption and the separation of sales from demo claims. Report changed files, tests, remaining risks and any separate database or function release needed. Keep credentials and personal records out of the response.

