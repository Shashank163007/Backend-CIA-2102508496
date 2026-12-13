import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import { z } from "zod";
import pg from "pg";
import { databaseTls } from "./config/database-tls.js";

class ProvisionError extends Error {}

function requireMatch(condition, message) {
  if (!condition) throw new ProvisionError(message);
}

export async function provisionAdmin(client, email) {
  requireMatch(z.email().safeParse(email).success, "Invalid email format.");
  await client.query("begin");
  let id, changed;
  try {
    await client.query("set local lock_timeout='5s'");
    const { rows } = await client.query(
      `select u.id, u.email_confirmed_at, p.role, p.account_status
       from auth.users u join app.profiles p on p.id=u.id
       where u.email::text collate "C" = $1 for update of p`,
      [email],
    );
    requireMatch(rows.length === 1, "Expected exactly one matching account and profile.");
    const account = rows[0];
    requireMatch(account.email_confirmed_at, "Email is not verified.");
    requireMatch(account.account_status === "active", "Account is not active.");
    id = account.id;
    changed = account.role !== "admin";
    if (changed) {
      const result = await client.query(
        `update app.profiles p set role='admin'
         from auth.users u where p.id=$1 and u.id=p.id
           and u.email::text collate "C"=$2 and u.email_confirmed_at is not null
           and p.role='customer' and p.account_status='active'
         returning p.role`,
        [id, email],
      );
      requireMatch(result.rowCount === 1 && result.rows[0].role === "admin",
        "Account changed before promotion.");
    }
    await client.query("commit");
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  }

  const result = await client.query(
    `select p.role from app.profiles p join auth.users u on p.id=u.id
     where p.id=$1 and u.email::text collate "C"=$2
       and u.email_confirmed_at is not null and p.account_status='active'`,
    [id, email],
  );
  requireMatch(result.rows[0]?.role === "admin", "Post-commit verification failed. Review the account.");
  return changed ? "Promoted one verified account. Confirmed role: admin." :
    "Already admin. Verified without changes.";
}

function promptEmail() {
  // Only the operator sees this dialog. Never put the address in process arguments.
  const script = `
    Add-Type -AssemblyName Microsoft.VisualBasic
    $address = [Microsoft.VisualBasic.Interaction]::InputBox(
      'Enter the exact verified email for the Shopsted administrator. Click OK to promote only this account. Cancel makes no changes. Do not enter a password.',
      'Shopsted - Provision administrator')
    [Console]::Out.Write($address)
  `;
  return execFileSync("powershell.exe", ["-NoProfile", "-STA", "-Command", script],
    { windowsHide: true, encoding: "utf8", stdio: ["ignore","pipe","pipe"] });
}

if (import.meta.main) {
  let client;
  try {
    const env = parseEnv(await readFile(new URL("../.env", import.meta.url), "utf8"));
    const url = new URL(env.MIGRATION_DATABASE_URL);
    const ref = new URL(env.SUPABASE_URL).hostname.split(".")[0];
    requireMatch(
      ["postgres:","postgresql:"].includes(url.protocol) && !url.search && !url.hash &&
      (!url.port || url.port === "5432") && url.password &&
      ((url.hostname === "db." + ref + ".supabase.co" && url.username === "postgres") ||
       (url.hostname.endsWith(".pooler.supabase.com") && url.username === "postgres." + ref)),
      "Check operator database and project settings."
    );
    const email = promptEmail();
    requireMatch(email, "Cancelled. No changes made.");
    client = new pg.Client({ connectionString:url.href, ssl:databaseTls(), connectionTimeoutMillis:10000 });
    client.on("error", () => { process.exitCode = 1; });
    await client.connect();
    console.log(await provisionAdmin(client, email));
  } catch (error) {
    console.error(error instanceof ProvisionError ? error.message : "Operator command failed. Check configuration and account status.");
    process.exitCode = 1;
  } finally {
    await client?.end().catch(() => {});
  }
}
