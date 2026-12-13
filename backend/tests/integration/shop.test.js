import { configureSession } from "../../src/repositories/db.js";
import test from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { mkdtemp } from "node:fs/promises";
import { run } from "../../src/migrate.js";
import { provisionAdmin } from "../../src/provision-admin.js";
import { deliverNext } from "../../src/services/email.js";
import { claimEmail, finishEmail } from "../../src/repositories/email.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { tmpdir } from "node:os";
import { join } from "node:path";
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";
import request from "supertest";
import { createApp } from "../../src/app.js";

test("Shopsted on isolated PostgreSQL", async (t) => {
  const port = 30000 + Math.floor(Math.random() * 20000),
    password = randomUUID();
  const cluster = new EmbeddedPostgres({
    databaseDir: await mkdtemp(join(tmpdir(), "shopsted-")),
    port,
    password,
    persistent: false,
    authMethod: "scram-sha-256",
    initdbFlags: ["--locale=C", "--encoding=UTF8"],
    onLog() {},
  });
  await cluster.initialise();
  await cluster.start();
  let pool;
  t.after(async () => {
    await pool?.end();
    await owner.end();
    await cluster.stop();
  });
  const owner = cluster.getPgClient("postgres", "127.0.0.1");
  await owner.connect();

  await owner.query(
    "create role anon;create role authenticated;create schema auth;create table auth.users(id uuid primary key,raw_user_meta_data jsonb,email_confirmed_at timestamptz,email text)",
  );
  // The initial session retains fixture ownership. New logins use a non-superuser.
  await owner.query(
    "create role installer createdb createrole; grant installer to postgres; grant create on database postgres to installer; grant usage on schema auth to installer; grant select,references,trigger on auth.users to installer; alter role postgres set role=installer",
  );
  const pendingId = randomUUID();
  await owner.query("insert into auth.users values ($1, $2, null)", [
    pendingId,
    { role: "admin" },
  ]);
  const url = `postgresql://postgres:${password}@127.0.0.1:${port}/postgres`;
  const cli = (mode) =>
    promisify(execFile)(process.execPath, ["src/migrate.js", mode], {
      env: { ...process.env, MIGRATION_DATABASE_URL: url },
    });
  await t.test(
    "runner rolls back failed DDL and refuses premature seed",
    async () => {
      await assert.rejects(run("seed", url));
      await owner.query("create schema app");
      await assert.rejects(run("migrate", url), { code: "42P06" });
      const result = await owner.query(
        "select to_regrole('shopsted_runtime') runtime,to_regnamespace('shopsted_ops') ops",
      );
      assert.deepEqual(result.rows[0], { runtime: null, ops: null });
      await owner.query("alter schema app rename to fixture_conflict");
    },
  );
  await t.test(
    "ordered migrations serialize, verify history and skip repeats",
    async () => {
      const applied = await Promise.all([
        run("migrate", url),
        run("migrate", url),
      ]);
      assert.deepEqual(applied.flat(), [
        "001_security.sql",
        "002_tables.sql",
        "003_access.sql",
        "004_email_outbox.sql",
      ]);
      assert.match((await cli("migrate")).stdout, /committed: 0/);
      await owner.query("alter role postgres reset role");
      const history = await owner.query(
        "select * from shopsted_ops.history order by version",
      );
      assert.equal(history.rowCount, 4);
      await owner.query(
        "update shopsted_ops.history set checksum='changed' where version=1",
      );
      await assert.rejects(run("migrate", url), /Migration drift/);
      await owner.query(
        "update shopsted_ops.history set checksum=$1 where version=1",
        [history.rows[0].checksum],
      );
      assert.equal(
        (await owner.query("select * from app.products")).rowCount,
        0,
      );
      assert.equal(
        (
          await owner.query(
            "select * from pg_tables where schemaname='app' and rowsecurity",
          )
        ).rowCount,
        15,
      );
      assert.equal(
        (
          await owner.query(
            "select has_schema_privilege('shopsted_runtime','shopsted_ops','usage') allowed",
          )
        ).rows[0].allowed,
        false,
      );
    },
  );
  await t.test("demo CLI is separate and repeatable", async () => {
    await cli("seed");
    const snapshot = async () =>
      (
        await owner.query(`
      select p.id, p.sku, p.price_paise, i.physical_quantity, i.id inventory_id,
             img.storage_path, p.category_id
      from app.products p join app.inventory i on i.product_id=p.id
      join app.product_images img on img.product_id=p.id order by p.sku
    `)
      ).rows;
    const first = await snapshot();
    assert.equal(first.length, 30);
    assert.equal(new Set(first.map((p) => p.category_id)).size, 6);
    assert.equal(new Set(first.map((p) => p.storage_path)).size, 30);
    assert.ok(first.every((p) => p.price_paise > 0 && p.physical_quantity > 0));
    await cli("seed");
    assert.deepEqual(await snapshot(), first);
    assert.equal(
      (await owner.query("select * from app.inventory_movements")).rowCount,
      30,
    );
    assert.equal((await owner.query("select * from app.orders")).rowCount, 0);
  });
  const runtimePassword = randomUUID();
  await t.test(
    "pre-existing pending accounts stay customers and runtime starts without a password",
    async () => {
      const result = await owner.query(
        "select role from app.profiles where id=$1",
        [pendingId],
      );
      assert.equal(result.rows[0].role, "customer");
      const roles = await owner.query(
        "select rolpassword is null as unset from pg_authid where rolname='shopsted_runtime'",
      );
      assert.equal(roles.rows[0].unset, true);
      // Test cluster only. Bind a one-use random value without placing it in the SQL text.
      await owner.query("select set_config('fixture.runtime', $1, false)", [
        runtimePassword,
      ]);
      await owner.query(
        "do $$ begin execute format('alter role shopsted_runtime password %L', current_setting('fixture.runtime')); end $$",
      );
    },
  );
  pool = new pg.Pool({
    host: "127.0.0.1",
    port,
    user: "shopsted_runtime",
    database: "postgres",
    password: runtimePassword,
    onConnect: configureSession,
  });

  const users = {};
  let scheduled = 0;
  const api = request(
    createApp({
      pool,
      mail: {
        schedule: () => scheduled++,
        recover: (_req, res) => res.sendStatus(204),
      },
      origins: [],
      auth: { getUser: async (key) => ({ data: { user: users[key] } }) },
      bucket: {
        getPublicUrl: (path) => ({
          data: { publicUrl: "https://images.invalid/" + path },
        }),
      },
    }),
  );
  await api.get("/api/v1/health").expect(200);
  for (const name of ["alice", "bob", "admin", "pending"]) {
    const id = randomUUID();
    users[name] = {
      id,
      email_confirmed_at: name === "pending" ? null : new Date(),
    };
    await owner.query(
      'insert into auth.users values($1,\'{"role":"admin"}\',$2,$3)',
      [id, users[name].email_confirmed_at, name + "@example.test"],
    );
  }
  await t.test(
    "operator promotion is exact, verified, isolated and repeatable",
    async () => {
      const others = async () =>
        (
          await owner.query(
            "select * from app.profiles where id<>$1 order by id",
            [users.admin.id],
          )
        ).rows;
      const before = await others();
      await assert.rejects(
        provisionAdmin(owner, "missing@example.test"),
        /exactly one/,
      );
      await assert.rejects(
        provisionAdmin(owner, "Admin@example.test"),
        /exactly one/,
      );
      await assert.rejects(
        provisionAdmin(owner, "pending@example.test"),
        /not verified/,
      );
      await assert.rejects(
        provisionAdmin(owner, "admin@example.test "),
        /Invalid email/,
      );
      await assert.rejects(pool.query("select email from auth.users"), {
        code: "42501",
      });
      assert.match(
        await provisionAdmin(owner, "admin@example.test"),
        /Promoted one/,
      );
      assert.match(
        await provisionAdmin(owner, "admin@example.test"),
        /Already admin/,
      );
      assert.deepEqual(await others(), before);
    },
  );
  const queue = async () =>
    (
      await owner.query(
        "select kind,state,attempts from shopsted_ops.email_outbox order by id",
      )
    ).rows;
  await t.test(
    "welcome only on first verification, no direct queue access or duplicate claims",
    async () => {
      assert.equal((await queue()).length, 3);
      await owner.query(
        "update auth.users set email_confirmed_at=now() where id=$1",
        [users.pending.id],
      );
      await owner.query(
        "update auth.users set email_confirmed_at=now() where id=$1",
        [users.pending.id],
      );
      assert.equal((await queue()).length, 4);
      await owner.query(
        "update auth.users set email_confirmed_at=null where id=$1",
        [users.pending.id],
      );
      await assert.rejects(
        pool.query("select * from shopsted_ops.email_outbox"),
        { code: "42501" },
      );
      const jobs = (
        await Promise.all(Array.from({ length: 6 }, () => claimEmail(pool)))
      ).filter(Boolean);
      assert.equal(new Set(jobs.map((j) => j.id)).size, 4);
      assert.equal(jobs.filter((j) => !j.recipient).length, 1);
      for (const job of jobs) {
        assert.equal(job.kind, "welcome");
        await finishEmail(pool, job, job.recipient ? "sent" : "skipped");
      }
      assert.equal(await claimEmail(pool), null);
    },
  );
  const call = (method, path, who = "alice", body) =>
    api[method]("/api/v1" + path)
      .auth(who, { type: "bearer" })
      .send(body);
  const data = async (req, status = 200) =>
    (await req.expect(status)).body.data;
  await t.test("auth, verified email and metadata isolation", async () => {
    for (const name of ["invalid", "pending"])
      await call("get", "/me", name).expect(401);
    assert.equal((await data(call("get", "/me"))).role, "customer");
    assert.equal(scheduled, 1);
    await call("patch", "/me", "alice", { role: "admin" }).expect(422);
  });
  const product = (await data(call("get", "/products?q=Headphones")))[0];
  const address = {
    recipientName: "Test",
    phone: "9000000000",
    line1: "Test",
    city: "Pune",
    state: "MH",
    postalCode: "411001",
  };
  const save = async (who) =>
    (await data(call("post", "/addresses", who, address), 201)).id;
  const addressId = await save("alice");
  const add = (who, quantity = 1) =>
    call("post", "/cart/items", who, { productId: product.id, quantity });
  await t.test("ownership and cart quantity", async () => {
    await call("delete", "/addresses/" + addressId, "bob").expect(404);
    await add("alice", 21).expect(409);
    const item = (await data(add("alice"))).items[0];
    await call("delete", "/cart/items/" + item.id, "bob").expect(404);
    assert.equal(
      (
        await data(
          call("patch", "/cart/items/" + item.id, "alice", { quantity: 2 }),
        )
      ).subtotalPaise,
      259800,
    );
    await call("delete", "/cart/items/" + item.id).expect(204);
  });
  const quote = { addressId, deliveryType: "standard" };
  const body = { ...quote, paymentMethod: "cod" };
  const place = (who = "alice", payload = body, key = randomUUID()) =>
    call("post", "/orders", who, payload).set("Idempotency-Key", key);
  await t.test(
    "quote, simultaneous retries, ownership and release",
    async () => {
      await add("alice").expect(200);
      assert.equal(
        (await data(call("post", "/checkout/quote", "alice", quote)))
          .totalPaise,
        134800,
      );
      await place("alice", { ...body, expectedTotalPaise: 1 }).expect(409);
      const beforeCheckout = scheduled;
      const key = randomUUID();
      const pair = await Promise.all([
        place("alice", body, key),
        place("alice", body, key),
      ]);
      assert.equal(scheduled, beforeCheckout + 1);
      assert.deepEqual(pair.map((x) => x.status).sort(), [200, 201]);
      const order = pair[0].body.data;
      assert.equal(order.id, pair[1].body.data.id);
      await place("alice", { ...body, deliveryType: "express" }, key).expect(
        409,
      );
      const path = "/orders/" + order.id;
      await call("get", path, "bob").expect(404);
      const cancel = () =>
        call("post", path + "/cancel", "alice", { reason: "private reason" });
      assert.equal((await data(cancel())).payment.status, "cancelled");
      await cancel().expect(409);
      assert.equal(scheduled, beforeCheckout + 2);
      assert.equal(
        (await data(call("get", "/products/" + product.slug)))
          .availableQuantity,
        20,
      );
    },
  );
  await t.test(
    "one order notification per checkout and bounded SMTP retries before cancellation",
    async () => {
      assert.deepEqual(
        (await queue()).slice(4).map((x) => x.kind),
        ["order_placed", "cancelled"],
      );
      const seen = [];
      for (let attempt = 1; attempt <= 5; attempt++) {
        const outcome = await deliverNext(pool, async (job) => {
          seen.push(job);
          throw Object.assign(Error("transient"), { responseCode: 451 });
        });
        assert.equal(outcome, attempt === 5 ? "failed" : "retry");
        if (attempt < 5) {
          assert.equal(await claimEmail(pool), null);
          await owner.query(
            "update shopsted_ops.email_outbox set available_at=now() where kind='order_placed'",
          );
        }
      }
      assert.equal(seen.length, 5);
      assert.equal(new Set(seen.map((j) => j.id)).size, 1);
      assert.equal(seen[0].recipient, "alice@example.test");
      assert.equal(seen[0].order.items[0].quantity, 1);
      assert.equal((await queue())[4].state, "failed");
      const cancellation = await claimEmail(pool);
      assert.equal(cancellation.kind, "cancelled");
      await finishEmail(pool, cancellation, "sent");
      assert.equal(
        (await pool.query("select status from orders")).rows[0].status,
        "cancelled",
      );
    },
  );
  await t.test("dispatch, transition guards, COD and privacy", async () => {
    await add("alice").expect(200);
    const order = await data(place(), 201);
    const detail = await data(call("get", "/orders/" + order.id));
    const path = "/admin/shipments/" + detail.shipment.id + "/status";
    let expectedStatus = "order_placed";
    const change = (status, cashReceived = false) =>
      call("patch", path, "admin", {
        status,
        expectedStatus,
        cashReceived,
        internalRemarks: "private note",
        location: "Pune",
      });
    const beforeDispatch = scheduled;
    await change("delivered", true).expect(409);
    for (const status of [
      "confirmed",
      "packed",
      "shipped",
      "in_transit",
      "delayed",
      "in_transit",
      "reached_hub",
      "out_for_delivery",
    ]) {
      await change(status).expect(200);
      expectedStatus = status;
    }
    await change("delivered").expect(422);
    await change("delivered", true).expect(200);
    await change("delivered", true).expect(409);
    assert.equal(
      (await data(call("get", "/orders/" + order.id))).payment.status,
      "paid",
    );
    const tracking = await data(api.get("/api/v1/track/" + order.trackingId));
    assert.deepEqual(Object.keys(tracking).sort(), [
      "city",
      "currentStatus",
      "estimatedDelivery",
      "lastUpdated",
      "timeline",
      "trackingId",
    ]);
    assert.equal(tracking.timeline.length, 10);
    assert.equal(scheduled, beforeDispatch + 9);
    assert.deepEqual(
      (await queue()).slice(6).map((x) => x.kind),
      [
        "order_placed",
        "confirmed",
        "packed",
        "shipped",
        "delayed",
        "out_for_delivery",
        "delivered",
      ],
    );
    assert.doesNotMatch(
      JSON.stringify(tracking),
      /private|9000000000|updatedBy|payment|userId/,
    );
  });
  await t.test("admin products, category, inventory and overview", async () => {
    await call("get", "/admin/overview").expect(403);
    const admin = (method, path, body) =>
      call(method, "/admin/" + path, "admin", body);
    const category = await data(
      admin("post", "categories", { name: "Test", slug: "test" }),
      201,
    );
    const p = await data(
      admin("post", "products", {
        categoryId: category.id,
        sku: "TEST",
        slug: "test",
        name: "Test",
        pricePaise: 100,
        isActive: true,
        description: "Test",
      }),
      201,
    );
    await admin("patch", "products/" + p.id, { isActive: false }).expect(200);
    await call("get", "/products/test").expect(404);
    const overview = await data(admin("get", "overview"));
    assert.equal(overview.paidRevenuePaise, 134800);
    const [row] = await data(admin("get", "inventory?q=Headphones"));
    assert.equal(row.physicalQuantity, 19);
    const adjust = (delta) =>
      admin("post", "inventory/adjust", {
        productId: product.id,
        warehouseId: row.warehouseId,
        delta,
        reason: "Test",
      });
    await adjust(-20).expect(409);
    assert.equal((await data(adjust(-18))).availableQuantity, 1);
  });
  await t.test(
    "late database failure rolls back stock, movements and order",
    async () => {
      await add("alice").expect(200);
      await owner.query(
        "create function public.reject_event() returns trigger language plpgsql as $$ begin raise exception 'test'; end $$; create trigger fail_once before insert on app.tracking_events for each row execute function public.reject_event()",
      );
      const snapshot = async () =>
        (
          await pool.query(
            "select (select count(*) from orders) orders,(select sum(reserved_quantity) from inventory) reserved,(select count(*) from inventory_movements) movements,(select count(*) from cart_items) items",
          )
        ).rows;
      const before = await snapshot();
      const beforeQueue = await queue();
      const beforeRollback = scheduled;
      await place().expect(500);
      assert.equal(scheduled, beforeRollback);
      assert.deepEqual(await queue(), beforeQueue);
      assert.deepEqual(await snapshot(), before);
      await owner.query(
        "alter table app.tracking_events disable trigger fail_once",
      );
    },
  );
  await t.test("only one customer reserves the last unit", async () => {
    await add("bob").expect(200);
    const bob = { ...body, addressId: await save("bob") };
    const pair = await Promise.all([place(), place("bob", bob)]);
    assert.deepEqual(pair.map((x) => x.status).sort(), [201, 409]);
    assert.equal(
      (await data(call("get", "/products/" + product.slug))).availableQuantity,
      0,
    );
  });
  await t.test(
    "failed delivery and returned notifications follow committed transitions",
    async () => {
      const {
        rows: [shipment],
      } = await pool.query(
        "select id from shipments where current_status='order_placed'",
      );
      let expectedStatus = "order_placed";
      for (const status of [
        "confirmed",
        "packed",
        "shipped",
        "in_transit",
        "reached_hub",
        "out_for_delivery",
        "failed_attempt",
        "returned_to_sender",
      ]) {
        await call(
          "patch",
          "/admin/shipments/" + shipment.id + "/status",
          "admin",
          { expectedStatus, status },
        ).expect(200);
        expectedStatus = status;
      }
      assert.deepEqual(
        (await queue()).slice(-2).map((row) => row.kind),
        ["failed_attempt", "returned_to_sender"],
      );
    },
  );
  await t.test(
    "abandoned claims expire and stale workers cannot acknowledge retries",
    async () => {
      const first = await claimEmail(pool);
      await owner.query(
        "update shopsted_ops.email_outbox set available_at=now()-interval '1 day' where id=$1",
        [first.id],
      );
      const next = await claimEmail(pool);
      assert.equal(first.id, next.id);
      assert.notEqual(first.lease, next.lease);
      await assert.rejects(finishEmail(pool, first, "sent"), /lease expired/);
      await finishEmail(pool, next, "sent");
    },
  );
  await t.test(
    "runtime cannot promote accounts or edit tracking history",
    async () => {
      await assert.rejects(pool.query("update profiles set role='admin'"), {
        code: "42501",
      });
      await assert.rejects(pool.query("delete from tracking_events"), {
        code: "42501",
      });
    },
  );

  await t.test(
    "suspended users and direct client roles are denied",
    async () => {
      await owner.query(
        "update app.profiles set account_status='suspended' where id=$1",
        [users.bob.id],
      );
      await call("get", "/me", "bob").expect(403);
      for (const role of ["anon", "authenticated"]) {
        const result = await owner.query(
          "select has_schema_privilege($1,'app','usage') access",
          [role],
        );
        assert.equal(result.rows[0].access, false);
      }
    },
  );
});
