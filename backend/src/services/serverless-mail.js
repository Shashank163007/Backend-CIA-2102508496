import { timingSafeEqual } from "node:crypto";
import { setTimeout as sleep } from "node:timers/promises";
import { deliverNext } from "./email.js";

// Stop starting jobs well before the Fluid invocation deadline. Each SMTP
// attempt still has its own network timeouts and a five-minute database lease.
export async function drainMail(next, { limit, budgetMs }, pause = sleep) {
  const deadline = Date.now() + budgetMs;
  let processed = 0;
  while (processed < limit && Date.now() < deadline) {
    const outcome = await next();
    if (outcome === "idle") break;
    processed++;
    if (outcome === "retry" || outcome === "failed") {
      console.warn(JSON.stringify({ service: "shopsted-mail", outcome }));
      if (outcome === "retry") break;
    }
    if (processed < limit && Date.now() + 2000 < deadline) await pause(2000);
    else break;
  }
  return processed;
}

export function serverlessMail({ pool, send, secret, waitUntil }) {
  if (typeof secret !== "string" || !/^[!-~]{32,256}$/.test(secret))
    throw Error("Missing or invalid CRON_SECRET");
  const expected = Buffer.from("Bearer " + secret);
  const next = () => deliverNext(pool, send);
  const report = () => console.error("Shopsted mail processing unavailable");
  return {
    schedule() {
      // Scheduling or delivery errors must never turn a committed order into a 500.
      try {
        waitUntil(drainMail(next, { limit: 3, budgetMs: 30000 }).catch(report));
      } catch {
        report();
      }
    },
    async recover(req, res) {
      const token = Buffer.from(req.get("authorization") ?? "");
      if (
        req.method !== "GET" ||
        token.length !== expected.length ||
        !timingSafeEqual(token, expected)
      ) {
        return res.sendStatus(401);
      }
      try {
        await drainMail(next, { limit: 12, budgetMs: 120000 });
        return res.status(204).end();
      } catch {
        report();
        return res.sendStatus(503);
      }
    },
  };
}
