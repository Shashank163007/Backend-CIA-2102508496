# Shopsted transactional email

On [Vercel Hobby](VERCEL.md), use the production Express entry and scheduled recovery instead of the standalone worker. The operator steps below cover local or persistent server operation. Both modes share migration 004, verified recipient selection, leases, retry rules and templates.

The API and Auth never call SMTP directly for business events. Migration 004 adds shopsted_ops.email_outbox beside migration history. The 15 application tables and HTTP contracts stay the same. There is no public or admin send endpoint. The API runs independently of the worker.

## Operator setup

1. Keep existing backend settings. Supply SMTP_HOST=smtp.gmail.com, SMTP_PORT=587, SMTP_USER (the Gmail mailbox), SMTP_PASS (a Gmail app password), SMTP_FROM_NAME=Shopsted and SMTP_FROM_EMAIL (the mailbox or a verified sender alias) privately. The worker uses the first FRONTEND_ORIGIN entry. Put the customer-facing HTTPS origin first in production. Use no trailing slash. Keep the migration owner credential out of worker environments.
2. Only after migration approval, run `npm.cmd --prefix backend run migrate` from the project root. This installs 004_email_outbox.sql. Existing verified accounts and historical orders are not backfilled. Future verification and shipment events start queuing immediately.
3. Keep signup and recovery templates in Supabase Auth. In the Supabase dashboard, open Authentication → Emails → Templates, enable the **Password changed** security notification and save. Check the sender and SMTP settings there separately. [Supabase email templates](https://supabase.com/docs/guides/auth/auth-email-templates)
4. Before sending, inspect pending counts and the oldest queued timestamp. On a test project use only authorized test accounts. Starting the worker processes **all eligible jobs**, so use a separate isolated project for a single-recipient delivery test. After sending is authorized run `npm.cmd --prefix backend run mail:worker` as a persistent process alongside the API. Stop with Ctrl+C. The worker requires STARTTLS with certificate verification on port 587. No SMTP connection is made by the test suite.

## Delivery behaviour

The verification trigger queues one welcome per user ID. The tracking trigger queues one notification per qualifying event, including separate confirmed and packed updates. Order placement includes purchased item snapshots, shipping, total, order number, tracking ID and estimated date. Tracking links open /track?id=... . Internal remarks, shipping addresses, OTPs and credentials are excluded.

The worker resolves the current confirmed email from auth.users for an active profile when claiming a job. Invalid or missing mailboxes are skipped. The runtime role can only claim and acknowledge jobs through fixed functions. The outbox holds no addresses or bodies. Retain completed keys for deduplication.

The worker sends serially and waits at least two seconds between jobs. Claims expire after five minutes. Jobs for a given order stay in sequence. Temporary failures retry after 1, 4, 16 and 64 minutes, up to five attempts total. Permanent SMTP rejections stop early. Stable Message-ID values reduce duplicate risk. If SMTP accepts a message and the worker crashes before acknowledgement, a retry can still deliver twice. Sent means the relay accepted the message.

Use the migration owner for aggregate monitoring. Investigate failed or skipped counts before any manual intervention. Never log SMTP responses, message bodies or credentials.

```sql
select state, kind, count(*), min(created_at) as oldest
from shopsted_ops.email_outbox
group by state, kind order by state, kind;
```

Run `npm.cmd --prefix backend test` for isolated PostgreSQL and injected transport tests. These checks do not exercise Gmail delivery, the Supabase dashboard toggle or an actual inbox.
