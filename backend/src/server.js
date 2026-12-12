import dotenv from "dotenv";
import { runtime } from "./config/runtime.js";
import { createApp } from "./app.js";
dotenv.config({ quiet: true });
try {
  const config = runtime(process.env);
  createApp(config).listen(config.port, "0.0.0.0");
} catch {
  console.error("Invalid Shopsted configuration");
  process.exitCode = 1;
}
