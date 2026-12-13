# Shopsted on Vercel Hobby

Use this setup for the personal, non-commercial academic demonstration only. [Vercel terms](https://vercel.com/legal/terms) restrict Hobby use. Keep both projects on Hobby, use the included vercel.app domains, and stay within [Hobby usage limits](https://vercel.com/docs/plans/hobby). No paid worker, queue, scheduler or add-on is required. Supabase and Gmail have separate quotas. This setup cannot guarantee free commercial operation or continuous service after a quota is exhausted.

## Project settings

After approval, use a revision containing backend/index.js and backend/vercel.json. The published v1.0.0-rc.1 tag predates them. Connect the same GitHub repository to two projects. Use main as the production branch. Do not import the repository root as a single project. Vercel can deploy immediately on import or push, so prepare production settings first.

| Setting | API | Web |
| --- | --- | --- |
| Suggested name | shopsted-api | shopsted-web |
| Root Directory | backend | frontend |
| Framework Preset | Express | Vite |
| Node.js | 24.x | 24.x |
| Install Command | npm ci | npm ci |
| Build Command | Framework default, override off | npm run build |
| Output Directory | Framework default, override off | dist |
| Function settings | Fluid compute enabled, 300 s, default Hobby memory, one region nearest Supabase | Static site |
| System environment variables | Automatically expose enabled | Default |

The API uses the [Express default export](https://vercel.com/docs/frameworks/backend/express) at backend/index.js with no listener, catch-all rewrite or API prefix in the project URL. The existing frontend/vercel.json handles browser deep links. Use production-only backend credentials. Keep previews separate with an isolated database and Auth project, or disable preview builds. Preview deployments do not install the mail route or dispatch mail, but database triggers still enqueue events in whichever database they use.

## Production environment

Use the actual assigned HTTPS origins below, without trailing slashes. Set secrets as sensitive values in Vercel settings. Never place them in vercel.json or client code. Redeploy after environment changes.

| Backend variable | Setting |
| --- | --- |
| NODE_ENV | production |
| FRONTEND_ORIGIN | Canonical frontend origin first, optional comma-separated additional exact HTTPS origins. No wildcard. First origin builds email links. |
| TRUST_PROXY_HOPS | 1 for direct Vercel ingress with no additional reverse proxy. Recheck the forwarding chain and client IPs before adding a proxy. |
| SUPABASE_URL | Project HTTPS URL |
| SUPABASE_PUBLISHABLE_KEY | Project publishable key for Auth |
| SUPABASE_SERVICE_ROLE_KEY | Server-only Storage service key |
| STORAGE_BUCKET | shopsted-products |
| DATABASE_URL | Supabase Session pooler, TCP 5432, shopsted_runtime.PROJECTREF username, percent-encoded password, postgres database, no query string |
| SMTP_HOST | smtp.gmail.com |
| SMTP_PORT | 587 |
| SMTP_USER | Gmail sender account |
| SMTP_PASS | Gmail app password |
| SMTP_FROM_NAME | Shopsted |
| SMTP_FROM_EMAIL | Sender mailbox or approved alias |
| CRON_SECRET | Independent random 32–256 character printable ASCII secret without spaces. Generate 32 random bytes as hex in a password manager. |

Vercel provides VERCEL_ENV. Do not set it manually in production. PORT is local only. Never upload backend/.env or set MIGRATION_DATABASE_URL on Vercel. The operator retains migration and administrator access locally.

| Frontend variable | Setting |
| --- | --- |
| VITE_API_BASE_URL | https://YOUR-API-HOST/api/v1 |
| VITE_SUPABASE_URL | Same project URL |
| VITE_SUPABASE_PUBLISHABLE_KEY | Public Auth key |
| VITE_OTP_LENGTH | 8 |

Configure Supabase Auth Site URL and allowed redirect URLs for the deployed web origin, including /reset-password. Keep email confirmation, Gmail SMTP and existing OTP templates. Verify the public image bucket and backend-only writes. Existing Shopsted migrations 001–004 already provide all required database objects. No migration, reseed, administrator change or database reset is needed.

## Runtime boundaries

Each warm function instance reuses a module-scoped pg pool with at most two connections, five-second idle cleanup and [attachDatabasePool](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package). Total connections scale with warm instances. Monitor Supabase pool usage. The [session pooler](https://supabase.com/docs/guides/database/connecting-to-postgres) preserves the restricted role check, search path, UTC and statement timeout across queries. Transaction pooling on 6543 cannot preserve these session settings. Keep backend/certs/supabase-root-2021.crt bundled and hostname verification enabled.

Hobby has a [4.5 MB request body limit](https://vercel.com/docs/functions/limitations), including multipart overhead. Use images under 4 MB on this host. Larger requests can receive 413 before Express sees them. The local 5 MiB validator remains intact. In-memory rate counters are per function instance and can reset across cold starts.

## Mail and recovery

The existing database triggers queue mail transactionally. Production schedules [waitUntil](https://vercel.com/docs/functions/functions-api-reference/vercel-functions-package) after a new checkout, cancellation, shipment transition or authenticated GET /api/v1/me. A verification completed entirely in Supabase becomes eligible immediately, but the first profile refresh, another qualifying request or cron must wake delivery. Checkout replays do not wake it. The worker claims due records across the shared outbox, never from client-provided recipient data.

The API project alone registers GET /internal/cron/mail for 02:15 UTC daily. Vercel supplies the CRON_SECRET bearer header. Unauthenticated calls return 401. Do not put the secret in a URL. [Hobby cron](https://vercel.com/docs/cron-jobs/usage-and-pricing) can run anywhere in the scheduled hour. HTTP success means the bounded check finished, not guaranteed SMTP delivery. Inspect the aggregate counts in [EMAIL.md](EMAIL.md) for failed or delayed jobs.

Normal wakes start up to three attempts over 30 seconds. Recovery starts up to twelve over 120 seconds. A running SMTP attempt may finish beyond that window within the function deadline. A transient failure stops the batch. Backoff intervals are eligibility times. With little traffic, delivery or a retry may wait for the next daily pass, and a large backlog can take multiple days. Cron invocations may be missed. Leases expire after five minutes. SMTP acceptance followed by a timeout before database acknowledgement can result in duplicate delivery. Gmail throttling or account security checks can also delay mail.

Keep npm run mail:worker for local development only. Before production handoff stop any local worker using the same database and check outstanding jobs. Do not start a polling daemon on Vercel.

## Post-deployment checks

Verify /api/v1/health returns 200 and ready. Check browser CORS from the real web origin, sign-in, recovery, customer ownership, admin authorization, public tracking and Storage images. Verify /internal/cron/mail rejects anonymous requests and the API project lists one scheduled job. An authorized invocation can send real pending mail. Verify a controlled order flow and mailbox receipt with explicit approval. Review function logs for connection, timeout and SMTP failures. Roll back to a previously tested deployment if necessary. Do not roll back database state as part of code rollback.
