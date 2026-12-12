# Deployment runbook (proposed Vercel + Render)
1. Create Supabase project, save secrets locally; configure Email Auth, SMTP, approved origins/redirect URLs, signup/recovery templates. Test external Gmail OTP early.
2. Use dashboard Connect session pooler URI if direct IPv6 unavailable. Create restricted app DB role and private schema using migration/admin connection; retain admin migration credentials outside runtime. Apply migrations and seed categories/products/one warehouse. No production fake orders. Create admin account via dashboard/verified signup and promote via operator SQL. Never commit actual credentials.
3. Backend environment template: PORT, NODE_ENV, SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, SUPABASE_SERVICE_ROLE_KEY (Storage only), DATABASE_URL (restricted app role), FRONTEND_ORIGIN, STORAGE_BUCKET. Frontend: VITE_API_BASE_URL (including /api/v1), VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY. Use platform secret settings. Validate config at startup. Ignore .env and variants except examples.
4. Deploy backend from backend/ with npm ci and npm start, health check /api/v1/health; bind platform PORT and 0.0.0.0. Configure CORS for deployed frontend and local dev only. Deploy frontend from frontend/ with npm ci && npm run build, dist output, SPA route rewrite. Configure final URLs in Supabase Auth and both apps. Confirm platform plan availability, pricing and cold starts before choosing; free hosting is not guaranteed.
5. Run T01–T24 as applicable on safe test data and deployed smoke test. Verify public repo and built JS contain no secrets. Document live URLs, setup and limitations. Do not claim deployed until verified. Roll back deployment to last working commit if required.

## Shopsted operator procedure
Inspect the target project for existing app objects, roles and Auth triggers before first installation. Do not baseline a manually installed schema by blindly inserting history. Use MIGRATION_DATABASE_URL in backend/.env on the operator machine only. A process variable takes precedence. Use the migration owner with role and schema creation, Auth references, select and trigger privileges. Prefer the direct database endpoint on 5432, or a session pooler on 5432 for IPv4. Use a percent-encoded password, verified TLS and no query parameters. Keep both app and shopsted_ops outside exposed schemas.

After explicit operator approval run from the repository root

```text
npm.cmd --prefix backend run migrate
```

The CLI serializes operations with a transaction advisory lock. It applies consecutive numbered SQL files and records SHA-256 checksums and timestamps in shopsted_ops.history in one transaction. Applied files are immutable. Add new numbered files with the same BEGIN and COMMIT wrapper. A failed batch rolls back. On connection loss check history before retrying. Never print connection strings for troubleshooting.

The runtime role starts without a password. After migration install the PostgreSQL client if needed and configure a private libpq service named shopsted_owner for the same database with verify-full TLS, correct CA and owner username. Run `psql -X -W service=shopsted_owner` and enter the owner password at the prompt. Inside psql run

```text
SET password_encryption = 'scram-sha-256';
\password shopsted_runtime
\q
```

Enter a fresh password from a password manager at the hidden prompts. Use the same procedure for rotation, then update DATABASE_URL privately and restart the API. Never put the password in SQL files, shell arguments or command history. Remove MIGRATION_DATABASE_URL from the API environment. Local API port defaults to 5000. Hosted PORT overrides it.

With separate approval run `npm.cmd --prefix backend run seed:demo` for the optional demonstration catalogue and initial warehouse. It requires current migration history and preserves existing stock. Without it create an active warehouse before adding products.

Use the direct PostgreSQL host or Supabase session pooler on port 5432. Set DATABASE_URL privately using the corresponding username shopsted_runtime or shopsted_runtime.PROJECTREF and percent-encoded password. Omit query parameters and template brackets. Both the API and migration CLI load the public Supabase CA from backend/certs/supabase-root-2021.crt for verified remote TLS. Include it in deployment. On CA rotation verify the replacement against the project dashboard before updating this file. Use exact comma-separated FRONTEND_ORIGIN origins without trailing slash. Set TRUST_PROXY_HOPS only after verifying a fixed proxy chain that overwrites incoming forwarding headers. Zero is the direct default. Check rate limiting from two clients behind the host proxy.

Create public bucket shopsted-products with 5 MiB limit and image/webp allowed. Express accepts JPEG, PNG or WebP, decodes and converts to WebP. Ensure no client write policies cover this bucket including broad storage.objects policies. Only the backend uses the service role for Storage. Review orphaned objects or broken links after interrupted operations because Storage and PostgreSQL commits are separate.

Enable email confirmation and configure signup and recovery templates with {{ .Token }} and custom SMTP. Set the app site URL and allowlisted redirects. Test registration and recovery with an external inbox. For admin provisioning, verify the intended account's UUID and email in Auth after confirmation. With separate operator authorization run in the SQL editor after substituting that verified UUID

```sql
update app.profiles p set role='admin', updated_at=now()
from auth.users u where u.id=p.id and p.id='<verified UUID>'::uuid
and u.email_confirmed_at is not null and p.account_status='active'
returning p.id,p.role;
```

Expect exactly one matching row. Verify GET /me. Never expose this operation as a route.

Use backend/render.yaml as the Blueprint path with the repository root as context. Supply secret settings through the host and use its PORT. After authorization verify HTTPS readiness, CORS, Auth, image writes and T01–T24 on isolated records. Keep the previous service revision available for rollback.
