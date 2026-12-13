# Shopsted progress

## v1.0.0-rc.2 · Vercel preparation

Release checks passed with 28 backend tests, frontend ESLint and a Vite production build. Vite reported a main chunk over 500 kB. The existing SPA fallback rewrites deep links to /index.html. The configured public Supabase bucket product-images matched the live bucket and a catalogue image returned HTTP 200 as WebP. Updated the deployment examples to match. Hosted smoke testing remains pending.

Added a production Express entry, a limited shared session pool, post-commit mail scheduling and one authenticated daily recovery job. The local server and worker remain available. Ran `npm.cmd --prefix backend test` with isolated PostgreSQL and offline mail transport. All 28 tests passed. See [Vercel settings](VERCEL.md) for runtime limits and hosted checks. No new database migration, push or deployment was performed.

## v1.0.0-rc.1 · 13 December 2026

The customer storefront, administrator dashboard, Express API, database migrations and transactional mail worker are ready for this release candidate. No deployment was performed for this checkpoint.

### Verified against live services

- Supabase migrations 001–004 were applied and verified. The application uses a restricted runtime role and verified PostgreSQL TLS. The 15 commerce tables have RLS enabled. The private operations schema holds migration history and the mail outbox.
- The demonstration seed created 30 products across six categories, one warehouse, 30 inventory records and 30 public WebP illustrations. Replaying the seed preserved IDs and quantities. No fake orders or customers were seeded.
- The operator verified signup and recovery OTP delivery. Both forms accept eight digits. One verified administrator was provisioned privately.
- The operator completed the customer-to-admin workflow against live Supabase, including checkout, shipment updates, COD delivery and receipt of the final delivery email.
- During that workflow the detached mail worker exited after a broken console pipe. Three unattempted intermediate updates were skipped once the order had been delivered. The delivery notification was accepted by Gmail on its first attempt. The worker now handles closed console pipes, and polling was verified after restart. The operator confirmed inbox receipt. See [mail operations](EMAIL.md).

### Final local release checks

| Command | Result |
| --- | --- |
| `npm.cmd --prefix backend test` | 24 passed, 0 failed, 0 skipped on isolated PostgreSQL, including worker and retry regressions |
| `npm.cmd --prefix frontend run lint` | Passed |
| `npm.cmd --prefix frontend run build` | Passed. Vite warned about the main bundle exceeding 500 kB after minification. |

The release review covered the Git index and all local commits for sensitive configuration and generated files. Only configuration templates and the public database CA belong in version control.

### Pending before deployment

Set production origins, Auth redirect URLs and worker settings. Confirm the native Supabase password-change notification setting. Run deployed browser and service checks from [TESTING.md](TESTING.md), including a complete shipment notification sequence. The manual lifecycle check does not establish that every acceptance case passed in production.

### Project records

The v1 API and database contracts reached CONTRACT_READY before parallel frontend and backend development. The backend includes transactional stock reservation, idempotency, order snapshots, cancellation and dispatch, COD settlement, public tracking, product image controls and an operator-only provisioning command. See [setup](../README.md), [API](API.md), [database](DATABASE.md) and [deployment](DEPLOYMENT.md).
