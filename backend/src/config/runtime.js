import { configureSession } from "../repositories/db.js";
import { z } from "zod";
import pg from "pg";
import { databaseTls } from "./database-tls.js";
import { createClient } from "@supabase/supabase-js";
export function runtime(env, { serverless = false } = {}) {
  const c = z
    .object({
      TRUST_PROXY_HOPS: z.coerce.number().int().min(0).max(5).default(0),
      PORT: z.coerce.number().int().min(1).max(65535).default(5000),
      NODE_ENV: z.enum(["production", "development", "test"]),
      SUPABASE_URL: z.url({ protocol: /^https$/ }),
      SUPABASE_PUBLISHABLE_KEY: z.string().min(10),
      SUPABASE_SERVICE_ROLE_KEY: z.string().min(10),
      STORAGE_BUCKET: z.string().regex(/^[a-zA-Z0-9_-]+$/),
      DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
      FRONTEND_ORIGIN: z.string().min(1),
    })
    .parse(env);
  const origins = c.FRONTEND_ORIGIN.split(",").map((x) => x.trim());
  const db = new URL(c.DATABASE_URL);
  if (
    !/^shopsted_runtime(\.[a-z0-9]+)?$/.test(db.username) ||
    (serverless && db.port && db.port !== "5432") ||
    db.search ||
    !db.password ||
    origins.some(
      (x) =>
        new URL(x).origin !== x ||
        !/^https?:/.test(x) ||
        (c.NODE_ENV === "production" && !x.startsWith("https:")),
    ) ||
    c.SUPABASE_PUBLISHABLE_KEY === c.SUPABASE_SERVICE_ROLE_KEY
  )
    throw Error("configuration");
  const pool = new pg.Pool({
    ...(serverless && {
      max: 2,
      idleTimeoutMillis: 5000,
      allowExitOnIdle: true,
    }),
    connectionString: c.DATABASE_URL,
    ssl: databaseTls(),
    connectionTimeoutMillis: 5000,
    onConnect: configureSession,
  });
  pool.on("error", () =>
    console.error(JSON.stringify({ service: "shopsted", event: "pool_error" })),
  );
  const client = (key) =>
    createClient(c.SUPABASE_URL, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  return {
    trustProxy: c.TRUST_PROXY_HOPS,
    port: c.PORT,
    pool,
    origins,
    auth: client(c.SUPABASE_PUBLISHABLE_KEY).auth,
    bucket: client(c.SUPABASE_SERVICE_ROLE_KEY).storage.from(c.STORAGE_BUCKET),
  };
}
