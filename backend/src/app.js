import express from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { randomUUID } from "node:crypto";
import { database, ready } from "./repositories/db.js";
import { check } from "./utils/errors.js";
import { routes } from "./routes/api.js";
export function createApp(
  { pool, origins, auth, bucket, trustProxy = 0, mail },
  app = express(),
) {
  const db = database(pool);
  if (trustProxy) app.set("trust proxy", trustProxy);
  app.disable("x-powered-by");
  app.use(
    (req, res, next) => {
      req.id = randomUUID();
      res.set("X-Request-Id", req.id).set("Cache-Control", "no-store");
      next();
    },
    helmet(),
    cors({ origin: origins }),
    express.json({ limit: "64kb", strict: true }),
  );
  const limit = (max) =>
    rateLimit({
      limit: max,
      windowMs: 60000,
      standardHeaders: true,
      legacyHeaders: false,
      handler() {
        check(false, 429, "RATE_LIMIT");
      },
    });
  app.get("/api/v1/health", async (req, res) => {
    check(await ready(db).catch(() => false), 503, "UNAVAILABLE");
    res.json({ data: { service: "shopsted", status: "ready" } });
  });
  if (mail) app.get("/internal/cron/mail", mail.recover);
  app.use("/api/v1", limit(240), routes({ db, auth, bucket, limit, mail }));
  app.use(() => check(false));
  app.use((err, req, res, next) => {
    const status =
      err.http ||
      {
        23505: 409,
        23503: 409,
        23514: 422,
        22003: 422,
        "22P02": 422,
        "entity.parse.failed": 400,
        "entity.too.large": 413,
      }[err.type || err.code] ||
      500;
    const code = err.http
      ? err.code
      : {
          409: "CONFLICT",
          422: "INVALID_INPUT",
          400: "BAD_JSON",
          413: "TOO_LARGE",
        }[status] || "SERVER_ERROR";
    if (status >= 500)
      console.error(
        JSON.stringify({
          service: "shopsted",
          requestId: req.id,
          status,
          code,
        }),
      );
    res.status(status).json({
      error: { code, message: code.replaceAll("_", " "), details: [] },
      requestId: req.id,
    });
  });
  return app;
}
