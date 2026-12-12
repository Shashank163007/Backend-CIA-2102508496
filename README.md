# Shopsted — Courier Tracking and Management System
Discover. Shop. Receive.

Single-vendor store with COD checkout and internal courier tracking. Backend Development CIA due 13 December 2026 EOD IST.
https://github.com/Shashank163007/Backend-CIA-2102508496

See [API](docs/API.md), [database](docs/DATABASE.md), [deployment](docs/DEPLOYMENT.md), [testing](docs/TESTING.md) and [progress](docs/PROGRESS.md).

## Backend setup

For transactional email, see [worker configuration and delivery safeguards](docs/EMAIL.md). The mail worker is a separate process.
Use Node 24 LTS and npm 11. From the project root in PowerShell run

```powershell
npm.cmd --prefix backend ci
npm.cmd --prefix backend test
if (-not (Test-Path backend/.env)) { Copy-Item backend/.env.example backend/.env }
```

Create the local environment file only if absent. Follow [the operator runbook](docs/DEPLOYMENT.md) to configure Supabase and fill the empty settings. Then run

```powershell
npm.cmd --prefix backend start
```

In another terminal run `Invoke-RestMethod http://localhost:5000/api/v1/health`. The readiness check verifies the database role, schema and final table. It does not contact Auth, Storage or SMTP. Use [the API contract](docs/API.md) for requests. The frontend uses Supabase Auth directly and sends access tokens to Express for commerce. All prices are INR paise. Tracking reflects internal fulfilment updates.

Only after operator approval, run `npm.cmd --prefix backend run migrate` from the project root. Demo data is a separate optional step with `npm.cmd --prefix backend run seed:demo`. See the operator runbook for role setup and TLS.
