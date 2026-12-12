# Acceptance gates
Do not mark passed until run. Use isolated development/test database or dedicated test data, never reset production.

| ID | Test | Expected |
|---|---|---|
| T01 | Register external Gmail, wrong OTP then valid OTP | wrong rejected; actual email received; verified session |
| T02 | Unverified account / missing / expired token | protected route 401 |
| T03 | Customer submits admin role in metadata or PATCH me | role stays customer; rejected field |
| T04 | Customer requests admin endpoint | 403 |
| T05 | Customer A requests B order/cart/address | 404, no disclosure |
| T06 | Admin creates category/product, adjusts stock | appears in catalogue; stock movement persisted |
| T07 | Add/update/remove cart and quote | correct totals, valid quantity |
| T08 | Tampered client price, inactive product, invalid address | server price authoritative or request rejected |
| T09 | Checkout | order/items/payment/shipment/event/movements persisted; cart cleared; stock reserved |
| T10 | Two concurrent customers buy last unit | only one succeeds; no oversell |
| T11 | Repeated checkout same key; changed payload | one order, replay original; changed request 409 |
| T12 | Inject failure during checkout | no partial rows or reservation; rollback |
| T13 | Cancel before dispatch twice | stock released once; second invalid transition rejected or safe replay |
| T14 | Dispatch and attempt repeat | physical/reserved reduced once |
| T15 | Invalid shipment status jump / stale expectedStatus | 409, history unchanged |
| T16 | Admin advances shipment and customer refreshes tracking | correct status and chronological events |
| T17 | Public tracking lookup | no name, address, phone, payment, internal remarks |
| T18 | Delivered COD | requires cashReceived; payment paid and order fulfilled atomically |
| T19 | Stock adjustment below reserved | 409 |
| T20 | Suspended user with existing token | 403 |
| T21 | Password recovery and resend | real delivery and valid reset; invalid code rejected |
| T22 | Deployed app direct route reload, CORS, mobile layout | works, no secrets in built assets |
| T23 | Data API anon/customer access to app schema; upload non-image | denied |
| T24 | Admin overview | reflects actual database counts and paid revenue |

Use API integration tests for transactions and permissions; browser smoke test on deployed URLs. Record commands, results and any unresolved failures in PROGRESS.md. Minimum demo: register -> verify -> login -> buy -> copy tracking -> admin updates -> customer/public tracking reflects change. Include one failed authorization demonstration. Do not substitute mocked Auth tests for live OTP verification.

## Local automation

The migration suite supplies an isolated loopback connection to the runner and both CLI commands. It tests migration-owner permissions, history checksums, concurrent attempts, rollback after a schema conflict, pending profile backfill and idempotent seeding. The application pool logs in directly as shopsted_runtime with a temporary test secret. No remote credentials are required.
Use Node 24 and run `npm.cmd --prefix backend ci` followed by `npm.cmd --prefix backend test` from the root. The integration suite starts an isolated temporary PostgreSQL 18 cluster, creates minimal auth.users and client role fixtures, applies all migrations and the demo seed, and exercises Express through Supertest under shopsted_runtime. It ignores DATABASE_URL. The runner needs a writable temporary directory and permission to start local PostgreSQL. Use a non-root account. A deliberate late trigger failure produces a redacted HTTP 500 log. The unit suite checks image decoding, MIME mismatch and conversion.

The identity fixture replaces SDK network calls only in tests. Verify actual Supabase OTP, token expiry, SMTP, Data API, Storage permissions and deployment separately. Check uploaded WebP visibility and deletion, oversized multipart and invalid image rejection. Verify the customer screen never displays internal remarks.
