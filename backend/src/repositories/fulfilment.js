import { list } from "./shop.js";
const summary = `select o.id,o.order_number,o.status,o.delivery_type,o.subtotal_paise,o.shipping_paise,o.total_paise,o.created_at,
 s.tracking_id,s.current_status shipment_status,s.estimated_delivery,p.status payment_status
 from orders o join shipments s on s.order_id=o.id join payments p on p.order_id=o.id`;
export const previous = (db, user, key) =>
  db.one(
    summary.replace("select o.id", "select o.request_hash,o.id") +
      " where o.user_id=$1 and o.idempotency_key=$2",
    user,
    key,
  );
export const orders = (db, q, user) =>
  list(
    db,
    q,
    summary +
      ` where ($1::uuid is null or o.user_id=$1) and ($2::text is null or o.status=$2)
 and (o.order_number ilike $3 or s.tracking_id ilike $3)`,
    [user, q.status, "%" + (q.q ?? "") + "%"],
    "o.created_at desc,o.id",
  );
export const order = (db, id, user, lock = false) =>
  db.one(
    `select id,user_id,order_number,warehouse_id,shipping_address,status,delivery_type,subtotal_paise,shipping_paise,total_paise,created_at,updated_at from orders where id=$1 and ($2::uuid is null or user_id=$2) ${lock ? "for update" : ""}`,
    id,
    user,
  );
export const orderItems = (db, id) =>
  db.rows(
    "select * from order_items where order_id=$1 order by product_id",
    id,
  );
export const payment = (db, id) =>
  db.one("select * from payments where order_id=$1", id);
export const shipment = (db, id) =>
  db.one("select * from shipments where id=$1", id);
export const byOrder = (db, id, lock = false) =>
  db.one(
    "select * from shipments where order_id=$1" + (lock ? " for update" : ""),
    id,
  );
export const track = (db, key) =>
  db.one(
    "select id,tracking_id,current_status,estimated_delivery,current_location city,updated_at last_updated from shipments where tracking_id=$1",
    key,
  );
export const events = (db, id, admin) =>
  db.rows(
    "select " +
      (admin ? "*" : "status,event_time,location,public_message") +
      " from tracking_events where shipment_id=$1 order by event_time,id",
    id,
  );
export const shipments = (db, q) =>
  list(
    db,
    q,
    `select s.*,o.order_number from shipments s join orders o on o.id=s.order_id
 where ($1::text is null or s.current_status=$1) and (s.tracking_id ilike $2 or o.order_number ilike $2)`,
    [q.status, "%" + (q.q ?? "") + "%"],
    "s.updated_at desc,s.id",
  );
export const stock = (db, ids, lock) =>
  db.rows(
    `select i.* from inventory i join warehouses w on w.id=i.warehouse_id
 where w.is_active and i.product_id=any($1::uuid[]) order by i.warehouse_id,i.product_id ${lock ? "for update of i" : ""}`,
    ids,
  );
export const lockStock = (db, warehouse, product) =>
  db.one(
    "select * from inventory where warehouse_id=$1 and product_id=$2 for update",
    warehouse,
    product,
  );
export const settle = (db, id, paid) =>
  db.one(
    `update payments set status=$2,paid_at=case when $2='paid' then now() end where order_id=$1 and status='pending' returning id`,
    id,
    paid ? "paid" : "cancelled",
  );
