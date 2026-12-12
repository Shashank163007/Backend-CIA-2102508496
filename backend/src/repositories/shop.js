import { check } from "../utils/errors.js";
const snake = (k) => k.replace(/[A-Z]/g, (c) => "_" + c.toLowerCase());
// Table names are source constants. Column keys come only from strict schemas.
export function insert(db, table, input) {
  const keys = Object.keys(input);
  return db.one(
    `insert into ${table}(${keys.map(snake)}) values(${keys.map((_, i) => "$" + (i + 1))}) returning *`,
    ...Object.values(input),
  );
}
export async function patch(db, table, id, input, owner) {
  const fields = Object.keys(input).map((k, i) => snake(k) + "=$" + (i + 2));
  const args = [id, ...Object.values(input)];
  if (
    ["profiles", "products", "orders", "shipments", "inventory"].includes(table)
  )
    fields.push("updated_at=now()");
  const scope = owner ? " and user_id=$" + args.push(owner) : "";
  return check(
    await db.one(
      `update ${table} set ${fields} where id=$1${scope} returning *`,
      ...args,
    ),
  );
}
export async function list(db, q, sql, args = [], sort = "id") {
  const { page, limit } = q;
  const { total } = await db.one(
    `select count(*) total from (${sql}) results`,
    ...args,
  );
  const data = await db.rows(
    `${sql} order by ${sort} limit $${args.length + 1} offset $${args.length + 2}`,
    ...args,
    limit,
    (page - 1) * limit,
  );
  return { data, meta: { page, limit, total } };
}
export const profile = (db, id) =>
  db.one("select * from profiles where id=$1", id);
export const address = (db, user, id) =>
  db.one("select * from addresses where user_id=$1 and id=$2", user, id);
export const removeAddress = (db, user, id) =>
  db.one(
    "delete from addresses where user_id=$1 and id=$2 returning id",
    user,
    id,
  );
export const images = (db, id) =>
  db.rows(
    "select * from product_images where product_id=$1 order by sort_order",
    id,
  );
const available = `coalesce((select max(physical_quantity-reserved_quantity) from inventory i join warehouses w on w.id=i.warehouse_id where w.is_active and i.product_id=p.id),0)`;
const catalogue = `select p.*,c.name category_name,${available} available_quantity,
 (select storage_path from product_images where product_id=p.id order by sort_order limit 1) image_path
 from products p join categories c on c.id=p.category_id`;
export const detail = (db, slug) =>
  db.one(catalogue + " where p.slug=$1 and p.is_active and c.is_active", slug);
export function products(db, q, admin) {
  const sort = {
    newest: "p.created_at desc",
    price_asc: "p.price_paise",
    price_desc: "p.price_paise desc",
    name: "p.name",
  }[q.sort];
  return list(
    db,
    q,
    catalogue +
      ` where ($1 or (p.is_active and c.is_active))
 and ($2::text is null or c.slug=$2) and p.price_paise between $3 and $4
 and (p.name ilike $5 or p.sku ilike $5 or p.brand ilike $5)
 and ($6::bool is null or (${available}>0)=$6)
 and ($7::bool is null or p.is_active=$7)`,
    [
      admin,
      q.category,
      q.minPrice ?? 0,
      q.maxPrice ?? 1000000000,
      "%" + (q.q ?? "") + "%",
      q.inStock,
      q.isActive,
    ],
    sort + ",p.id",
  );
}
export async function lockCart(db, user) {
  return (
    await db.one(
      "insert into carts(user_id) values($1) on conflict(user_id) do update set updated_at=now() returning id",
      user,
    )
  ).id;
}
export const items = (db, id, lock = false) =>
  db.rows(
    `select ci.id,ci.product_id,ci.quantity,p.name,p.price_paise,p.sku,
 p.is_active and c.is_active active,${available} available_quantity
 from cart_items ci join products p on p.id=ci.product_id join categories c on c.id=p.category_id
 where ci.cart_id=$1 order by p.id ${lock ? "for share of p,c" : ""}`,
    id,
  );
export const add = (db, id, b) =>
  db.one(
    `insert into cart_items(cart_id,product_id,quantity)
 select $1,id,$3 from products where id=$2 on conflict(cart_id,product_id) do update set quantity=cart_items.quantity+excluded.quantity returning id`,
    id,
    b.productId,
    b.quantity,
  );
export const change = (db, id, item, qty) =>
  qty
    ? db.one(
        "update cart_items set quantity=$3 where cart_id=$1 and id=$2 returning id",
        id,
        item,
        qty,
      )
    : db.one(
        "delete from cart_items where cart_id=$1 and id=$2 returning id",
        id,
        item,
      );
export const clear = (db, id) =>
  db.rows("delete from cart_items where cart_id=$1", id);
