# Shopsted — Courier Tracking and Management System

**Discover. Shop. Receive.**

Shopsted is a single-vendor storefront with cash-on-delivery checkout and courier tracking. Customers can follow shipment events by tracking ID. Administrators manage products, stock, orders and delivery. Tracking reflects internal fulfilment updates. Prices use integer INR paise.

## Release candidate v1.0.0-rc.1

The operator verified the customer-to-admin order lifecycle against live Supabase, including receipt of the delivery confirmation email. The local release checks passed with 24 backend tests, frontend lint and a production build. Hosting and deployed smoke tests are pending. See [verification notes](docs/PROGRESS.md).

## Local setup

For hosted setup see [Vercel Hobby deployment](docs/VERCEL.md). The backend Vercel entry uses bounded background mail processing and secured daily recovery. Local development retains the standalone worker.

Use Node.js 24 LTS and npm 11. From the project root in PowerShell, install dependencies and create any missing local configuration files.

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix frontend ci
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
if (-not (Test-Path frontend/.env)) { Copy-Item frontend/.env.example frontend/.env }
```

Follow the [operator runbook](docs/DEPLOYMENT.md) for Supabase Auth, PostgreSQL, TLS, Storage and administrator provisioning. Set the frontend API base to `http://localhost:5000/api/v1` and use only the Supabase URL and publishable key for browser Auth. Keep migration access separate from the restricted API login. Never commit local environment files.

Run these commands in separate terminals.

```powershell
npm.cmd --prefix backend start
npm.cmd --prefix frontend run dev
```

Open [the storefront](http://localhost:5173) and check [API readiness](http://localhost:5000/api/v1/health). Readiness checks PostgreSQL access. The [transactional email worker](docs/EMAIL.md) runs separately and sends real messages when enabled. Review the queue and configure the customer-facing origin before starting it.

## Verification

```powershell
npm.cmd --prefix backend test
npm.cmd --prefix frontend run lint
npm.cmd --prefix frontend run build
```

The backend suite starts temporary PostgreSQL and uses simulated Auth and SMTP responses. See [testing](docs/TESTING.md) for live checks. For a fresh authorized project, follow the runbook for migrations and optional demo data. The original Stitch screens in `design/stitch` are historical design references.

[API contract](docs/API.md) · [Architecture](docs/ARCHITECTURE.md) · [Database](docs/DATABASE.md) · [ERD](docs/ERD.md) · [Security](docs/SECURITY.md)
