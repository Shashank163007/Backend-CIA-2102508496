import dotenv from "dotenv";
import { setTimeout as sleep } from "node:timers/promises";
import { runtime } from "./config/runtime.js";
import { createMailer, deliverNext } from "./services/email.js";
import { guardWorkerLogs } from "./utils/worker-logging.js";

guardWorkerLogs(process.stdout, process.stderr);
dotenv.config({ quiet: true });
let pool;
let stopping = false;
for (const signal of ["SIGTERM", "SIGINT"])
  process.once(signal, () => {
    stopping = true;
  });
try {
  const config = runtime(process.env);
  pool = config.pool;
  const send = createMailer(process.env, config.origins[0]);
  await pool.query("select 'app.claim_email()'::regprocedure");
  while (!stopping) {
    let delay = 5000;
    try {
      const outcome = await deliverNext(pool, send);
      if (outcome !== "idle") {
        console.info(JSON.stringify({ service: "shopsted-mail", outcome }));
        delay = outcome === "retry" ? 30000 : 2000;
      }
    } catch {
      console.error("Shopsted mail worker database error");
      delay = 30000;
    }
    if (!stopping) await sleep(delay);
  }
} catch {
  console.error(
    "Check Shopsted mail settings, database connection and migration 004.",
  );
  process.exitCode = 1;
} finally {
  await pool?.end();
}
