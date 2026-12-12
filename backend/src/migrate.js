import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import { parseEnv } from "node:util";
import pg from "pg";
import { databaseTls } from "./config/database-tls.js";

const root = new URL("../../database/", import.meta.url);

function connection(value) {
  const url = new URL(value);
  const local = ["127.0.0.1", "localhost", "[::1]"].includes(url.hostname);
  if (
    !/^postgres(ql)?:$/.test(url.protocol) ||
    !url.hostname ||
    !url.username ||
    !url.password ||
    url.pathname.length < 2 ||
    url.hash ||
    (!local && url.port && url.port !== "5432") ||
    [...url.searchParams.keys()].some((key) => key !== "sslmode") ||
    url.username.startsWith("shopsted_runtime")
  ) {
    throw Error("Invalid migration configuration");
  }
  url.search = "";
  return new pg.Client({
    connectionString: url.href,
    ssl: local ? false : databaseTls(),
    connectionTimeoutMillis: 10000,
    application_name: "shopsted-migrations",
  });
}

async function script(path) {
  const source = (await readFile(new URL(path, root), "utf8"))
    .trim()
    .replaceAll("\r\n", "\n");
  // Keep standalone SQL usable while the runner owns the outer transaction.
  const body = /^begin;\s*([\s\S]+)\s*commit;$/i.exec(source)?.[1];
  if (!body || /^\s*(begin|commit|rollback)\s*;/im.test(body))
    throw Error("Invalid transaction wrapper");
  return { body, checksum: createHash("sha256").update(source).digest("hex") };
}

export async function run(mode, value) {
  if (!["migrate", "seed"].includes(mode)) throw Error("Unknown operation");
  const files = (await readdir(new URL("migrations/", root)))
    .filter((x) => x.endsWith(".sql"))
    .sort();
  if (
    !files.length ||
    files.some(
      (name, i) =>
        !/^\d{3}_[a-z0-9_]+\.sql$/.test(name) ||
        Number(name.slice(0, 3)) !== i + 1,
    )
  )
    throw Error("Invalid migration sequence");

  const client = connection(value);
  client.on("error", () => {
    process.exitCode = 1;
  });
  try {
    await client.connect();
    await client.query("begin");
    await client.query(
      "set local lock_timeout='10s'; set local statement_timeout='120s'; set local search_path=pg_catalog",
    );
    await client.query("select pg_advisory_xact_lock(724610, 1)");
    if (mode === "migrate") {
      await client.query(`
        create schema if not exists shopsted_ops;
        revoke all on schema shopsted_ops from public, anon, authenticated;
        create table if not exists shopsted_ops.history (
          version integer primary key, filename text unique not null,
          checksum text not null, applied_at timestamptz not null default clock_timestamp()
        );
        revoke all on shopsted_ops.history from public, anon, authenticated;
      `);
    }
    const { rows } = await client.query(
      "select * from shopsted_ops.history order by version",
    );
    if (
      rows.length > files.length ||
      (mode === "seed" && rows.length !== files.length)
    )
      throw Error("Migration history mismatch");
    const applied = [];
    for (const [index, name] of files.entries()) {
      const { body, checksum } = await script("migrations/" + name);
      const previous = rows[index];
      if (previous) {
        if (
          previous.version !== index + 1 ||
          previous.filename !== name ||
          previous.checksum !== checksum
        )
          throw Error("Migration drift");
        continue;
      }
      await client.query(body);
      await client.query("set local search_path=pg_catalog");
      await client.query(
        "insert into shopsted_ops.history(version,filename,checksum) values($1,$2,$3)",
        [index + 1, name, checksum],
      );
      applied.push(name);
    }
    if (mode === "seed")
      await client.query((await script("seeds/001_demo.sql")).body);
    await client.query("commit");
    return applied;
  } catch (error) {
    await client.query("rollback").catch(() => {});
    throw error;
  } finally {
    await client.end().catch(() => {});
  }
}

if (import.meta.main) {
  try {
    const mode = process.argv[2];
    const value =
      process.env.MIGRATION_DATABASE_URL ??
      parseEnv(await readFile(new URL("../.env", import.meta.url), "utf8"))
        .MIGRATION_DATABASE_URL;
    const applied = await run(mode, value);
    console.log(
      mode === "seed"
        ? "Demo seed committed."
        : "Migrations committed: " + applied.length,
    );
  } catch (error) {
    const code = /^[A-Z0-9]{5}$/.test(error.code)
      ? " (" + error.code + ")"
      : "";
    console.error(
      "Database operation failed" +
        code +
        ". Check operator configuration, TLS, permissions and migration history.",
    );
    process.exitCode = 1;
  }
}
