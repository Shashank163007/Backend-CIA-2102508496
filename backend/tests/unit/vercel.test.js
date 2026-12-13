import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import request from "supertest";
import { createApp } from "../../src/app.js";
import { runtime } from "../../src/config/runtime.js";
import {
  drainMail,
  serverlessMail,
} from "../../src/services/serverless-mail.js";

const secret = randomUUID();
const origins = ["https://shop.example.test"];
const env = {
  NODE_ENV: "production",
  SUPABASE_URL: "https://example.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: randomUUID(),
  SUPABASE_SERVICE_ROLE_KEY: randomUUID(),
  DATABASE_URL: new URL("postgresql://localhost/shopsted").href,
  FRONTEND_ORIGIN: origins[0],
  STORAGE_BUCKET: "products",
  CRON_SECRET: secret,
  SMTP_HOST: "smtp.gmail.com",
  SMTP_PORT: "587",
  SMTP_FROM_NAME: "Shopsted",
  SMTP_FROM_EMAIL: "mail@example.test",
  SMTP_USER: "mail@example.test",
  SMTP_PASS: randomUUID(),
};
const db = new URL(env.DATABASE_URL);
db.username = "shopsted_runtime.example";
db.password = randomUUID();
env.DATABASE_URL = db.href;

test("production Express export loads without a listener and enforces CORS and cron auth", async () => {
  const saved = { ...process.env };
  try {
    Object.assign(process.env, env, { VERCEL_ENV: "production" });
    const { default: app } = await import("../../index.js");
    const api = request(app);
    await api
      .get("/api/v1/me")
      .set("Origin", origins[0])
      .expect("Access-Control-Allow-Origin", origins[0])
      .expect(401);
    const denied = await api
      .get("/api/v1/me")
      .set("Origin", "https://other.example.test")
      .expect(401);
    assert.equal(denied.headers["access-control-allow-origin"], undefined);
    await api.get("/internal/cron/mail").expect(401);
  } finally {
    for (const key of [...Object.keys(env), "VERCEL_ENV"]) {
      if (saved[key] === undefined) delete process.env[key];
      else process.env[key] = saved[key];
    }
  }
});

test("serverless pool is small, TLS verified and rejects session-incompatible endpoints", async () => {
  const { pool } = runtime(env, { serverless: true });
  assert.equal(pool.options.max, 2);
  assert.equal(pool.options.ssl.rejectUnauthorized, true);
  assert.ok(pool.options.ssl.ca.length);
  await pool.end();
  const wrong = new URL(env.DATABASE_URL);
  wrong.port = "6543";
  assert.throws(() =>
    runtime({ ...env, DATABASE_URL: wrong.href }, { serverless: true }),
  );
});

test("daily recovery requires an exact bearer secret and never responds to HEAD", async () => {
  const { crons } = JSON.parse(
    await readFile(new URL("../../vercel.json", import.meta.url)),
  );
  assert.equal(crons.length, 1);
  assert.match(crons[0].schedule, /^\d+ \d+ \* \* \*$/);
  const path = crons[0].path;
  let calls = 0;
  const pool = {
    query: async () => {
      calls++;
      return { rows: [{ job: null }] };
    },
  };
  assert.throws(() => serverlessMail({ pool, secret: "" }));
  const local = request(createApp({ pool, origins }));
  await local.get(path).expect(404);
  const api = request(
    createApp({ pool, origins, mail: serverlessMail({ pool, secret }) }),
  );
  await api.get(path).expect(401);
  await api.get(path).auth(randomUUID(), { type: "bearer" }).expect(401);
  await api.head(path).auth(secret, { type: "bearer" }).expect(401);
  assert.equal(calls, 0);
  await api
    .get(path)
    .auth(secret, { type: "bearer" })
    .expect("Cache-Control", "no-store")
    .expect(204);
  assert.equal(calls, 1);
});

test("background work is registered, bounded and does not reject the request", async () => {
  let task;
  const mail = serverlessMail({
    pool: {
      query: async () => {
        throw Error("offline");
      },
    },
    secret,
    waitUntil: (promise) => {
      task = promise;
    },
  });
  mail.schedule();
  assert.ok(task instanceof Promise);
  await assert.doesNotReject(task);
  const limits = { limit: 3, budgetMs: 30000 };
  const pause = async () => {};
  assert.equal(await drainMail(async () => "sent", limits, pause), 3);
  assert.equal(await drainMail(async () => "retry", limits, pause), 1);
  assert.equal(await drainMail(async () => "idle", limits, pause), 0);
  assert.equal(
    await drainMail(async () => "sent", { ...limits, budgetMs: 0 }, pause),
    0,
  );
});
