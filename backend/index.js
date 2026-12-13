import express from "express";
import { attachDatabasePool, waitUntil } from "@vercel/functions";
import { createApp } from "./src/app.js";
import { runtime } from "./src/config/runtime.js";
import { createMailer } from "./src/services/email.js";
import { serverlessMail } from "./src/services/serverless-mail.js";

// Vercel reuses this module across requests. Local npm start uses src/server.js.
const config = runtime(process.env, { serverless: true });
attachDatabasePool(config.pool);
if (process.env.VERCEL_ENV === "production") {
  config.mail = serverlessMail({
    pool: config.pool,
    send: createMailer(process.env, config.origins[0]),
    secret: process.env.CRON_SECRET,
    waitUntil,
  });
}

const app = express();
createApp(config, app);
export default app;
