import pg from "pg";
import { check } from "../utils/errors.js";
pg.types.setTypeParser(20, (v) => {
  const n = Number(v);
  check(Number.isSafeInteger(n), 500, "NUMBER_RANGE");
  return n;
});
pg.types.setTypeParser(1082, (v) => v);
const camel = (row) =>
  Object.fromEntries(
    Object.entries(row).map(([k, v]) => [
      k.replace(/_([a-z])/g, (_, c) => c.toUpperCase()),
      v,
    ]),
  );
export function database(client) {
  async function rows(sql, ...args) {
    return (await client.query(sql, args)).rows.map(camel);
  }
  async function one(...args) {
    return (await rows(...args))[0];
  }
  async function transaction(work) {
    const conn = await client.connect();
    let destroy = false;
    try {
      await conn.query("begin");
      const result = await work(database(conn));
      await conn.query("commit");
      return result;
    } catch (e) {
      await conn.query("rollback").catch(() => {
        destroy = true;
      });
      throw e;
    } finally {
      conn.release(destroy);
    }
  }
  return { rows, one, transaction };
}
export async function ready(db) {
  return (
    await db.one(
      "select current_user='shopsted_runtime' and to_regclass('app.inventory_movements') is not null and current_schema()='app' as ok",
    )
  ).ok;
}
export async function configureSession(client) {
  const { rows } = await client.query("select current_user as runtime");
  check(rows[0].runtime === "shopsted_runtime", 503, "DATABASE_ROLE");
  await client.query(
    "set search_path=app,pg_catalog; set statement_timeout=15000; set timezone='UTC'",
  );
}
