import { readFileSync } from "node:fs";

// Scope the extra trust to PostgreSQL and retain hostname verification.
export function databaseTls() {
  return {
    rejectUnauthorized: true,
    ca: readFileSync(new URL("../../certs/supabase-root-2021.crt", import.meta.url)),
  };
}
