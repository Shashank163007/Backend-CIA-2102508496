import * as operations from "../services/admin.js";
import * as reports from "../repositories/admin.js";
import { upload } from "../middleware/upload.js";
import * as f from "../services/fulfilment.js";
import * as queries from "../repositories/fulfilment.js";
import { Router } from "express";
import { z } from "zod";
import { authorize } from "../middleware/auth.js";
import { action } from "../controllers/action.js";
import * as v from "../validators/input.js";
import * as r from "../repositories/shop.js";
import { shop } from "../services/shop.js";
import { check } from "../utils/errors.js";
export function routes(config) {
  // Service promises resolve after COMMIT. A rejected transaction never schedules work.
  async function withMail(operation) {
    const result = await operation;
    if (!result?.replay) config.mail?.schedule();
    return result;
  }
  const { db, bucket, limit } = config,
    api = Router(),
    store = shop(db, bucket);
  const { page, params, obj, str, id } = v;
  function route(method, path, role, schema, handler, status, ...middleware) {
    api[method](
      path,
      ...(role ? [authorize(config, role)] : []),
      ...middleware,
      action(schema, handler, status),
    );
  }
  const customer = (method, path, ...args) =>
    route(method, path, "customer", ...args);
  const admin = (method, path, ...args) =>
    route(method, "/admin" + path, "admin", ...args);
  // Email verification commits in Supabase Auth before the browser refreshes /me.
  route("get", "/me", "user", {}, ({ user }) => withMail(user));
  route(
    "patch",
    "/me",
    "user",
    { body: v.partial(v.profile) },
    async ({ user, body }) => ({
      ...(await r.patch(db, "profiles", user.id, body)),
      email: user.email,
    }),
  );
  route("get", "/categories", null, { query: page }, ({ query }) =>
    r.list(
      db,
      query,
      "select * from categories where is_active",
      [],
      "name,id",
    ),
  );
  route("get", "/products", null, { query: v.catalogue }, ({ query }) =>
    store.catalogue(query),
  );
  route(
    "get",
    "/products/:slug",
    null,
    { params: obj({ slug: v.slug }) },
    (x) => store.detail(x.params.slug),
  );
  customer("get", "/addresses", { query: page }, ({ user, query }) =>
    r.list(
      db,
      query,
      "select * from addresses where user_id=$1",
      [user.id],
      "created_at desc,id",
    ),
  );
  customer(
    "post",
    "/addresses",
    { body: v.address },
    ({ user, body }) => r.insert(db, "addresses", { ...body, userId: user.id }),
    201,
  );
  customer(
    "patch",
    "/addresses/:id",
    { params, body: v.partial(v.address) },
    ({ user, body, params }) =>
      r.patch(db, "addresses", params.id, body, user.id),
  );
  customer(
    "delete",
    "/addresses/:id",
    { params },
    async ({ user, params }) =>
      check(await r.removeAddress(db, user.id, params.id)),
    204,
  );
  customer("get", "/cart", {}, (x) => store.cart(x));
  customer(
    "post",
    "/cart/items",
    { body: obj({ productId: id, quantity: v.quantity }) },
    (x) => store.cart(x, "add"),
  );
  customer(
    "patch",
    "/cart/items/:id",
    { params, body: obj({ quantity: v.quantity }) },
    (x) => store.cart(x, "change"),
  );
  customer(
    "delete",
    "/cart/items/:id",
    { params },
    (x) => store.cart(x, "remove"),
    204,
  );

  customer(
    "post",
    "/checkout/quote",
    { body: v.quote },
    (x) => f.checkout(db, x, false),
    200,
    limit(30),
  );
  customer(
    "post",
    "/orders",
    { body: v.order },
    (x) => withMail(f.checkout(db, x, true)),
    201,
    limit(20),
  );
  customer("get", "/orders", { query: v.orders }, (x) =>
    queries.orders(db, x.query, x.user.id),
  );
  admin(
    "get",
    "/orders",
    { query: v.orders.extend({ q: str.optional() }) },
    (x) => queries.orders(db, x.query),
  );
  for (const register of [customer, admin]) {
    register("get", "/orders/:id", { params }, (x) =>
      f.orderDetail(db, x.params.id, register === customer ? x.user.id : null),
    );
    register(
      "post",
      "/orders/:id/cancel",
      { params, body: obj({ reason: str }) },
      (x) => withMail(f.transition(db, x, true)),
    );
  }
  route(
    "get",
    "/track/:trackingId",
    null,
    { params: obj({ trackingId: str }) },
    (x) => f.tracking(db, x.params.trackingId),
    200,
    limit(60),
  );
  admin("get", "/shipments", { query: v.shipments }, (x) =>
    queries.shipments(db, x.query),
  );
  admin("get", "/shipments/:id", { params }, async (x) =>
    f.shipmentDetail(db, await queries.shipment(db, x.params.id)),
  );
  admin("patch", "/shipments/:id/status", { params, body: v.transition }, (x) =>
    withMail(f.transition(db, x)),
  );

  admin("get", "/overview", {}, () => reports.overview(db));
  admin("get", "/products", { query: v.adminCatalogue }, (x) =>
    store.catalogue(x.query, true),
  );
  admin(
    "post",
    "/products",
    { body: v.product },
    (x) => operations.createProduct(db, x.body),
    201,
  );
  admin("patch", "/products/:id", { params, body: v.partial(v.product) }, (x) =>
    r.patch(db, "products", x.params.id, x.body),
  );
  admin("get", "/categories", { query: page }, (x) =>
    r.list(db, x.query, "select * from categories", [], "name,id"),
  );
  admin(
    "post",
    "/categories",
    { body: v.category },
    (x) => r.insert(db, "categories", x.body),
    201,
  );
  admin(
    "patch",
    "/categories/:id",
    { params, body: v.partial(v.category.extend({ isActive: z.boolean() })) },
    (x) => r.patch(db, "categories", x.params.id, x.body),
  );
  admin(
    "post",
    "/products/:id/images",
    { params, body: obj({ altText: str }) },
    (x) => operations.upload(db, bucket, x),
    201,
    limit(10),
    upload,
  );
  admin(
    "delete",
    "/products/:id/images/:imageId",
    { params: obj({ id, imageId: id }) },
    (x) => operations.removeImage(db, bucket, x.params),
    204,
  );
  admin("get", "/inventory", { query: v.inventory }, (x) =>
    reports.inventory(db, x.query),
  );
  admin("post", "/inventory/adjust", { body: v.adjust }, (x) =>
    operations.adjust(db, x),
  );
  return api;
}
