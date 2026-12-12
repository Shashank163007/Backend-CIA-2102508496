import { list } from "./shop.js";
export const inventory = (db, q) =>
  list(
    db,
    q,
    `select i.*,p.name,p.sku,w.name warehouse_name,
 i.physical_quantity-i.reserved_quantity available_quantity from inventory i join products p on p.id=i.product_id join warehouses w on w.id=i.warehouse_id
 where ($1::uuid is null or i.warehouse_id=$1) and ($2::bool is null or (physical_quantity-reserved_quantity<=low_stock_threshold)=$2)
 and (p.name ilike $3 or p.sku ilike $3)`,
    [q.warehouseId, q.lowStock, "%" + (q.q ?? "") + "%"],
    "p.name,i.id",
  );
export const initialize = (db, id) =>
  db.rows(
    "insert into inventory(product_id,warehouse_id) select $1,id from warehouses where is_active",
    id,
  );
export const overview = async (db) => ({
  ...(await db.one(`select (select count(*) from orders) order_count,
 (select coalesce(sum(amount_paise),0)::bigint from payments where status='paid') paid_revenue_paise,
 (select count(*) from inventory where physical_quantity-reserved_quantity<=low_stock_threshold) low_stock_count`)),
  recentOrders: await db.rows(
    "select id,order_number,total_paise,status,created_at from orders order by created_at desc limit 10",
  ),
  shipmentBreakdown: await db.rows(
    "select current_status,count(*) count from shipments group by current_status",
  ),
});
export const lockProduct = (db, id) =>
  db.one("select id from products where id=$1 for update", id);
export const image = (db, id, imageId) =>
  db.one(
    "select * from product_images where product_id=$1 and id=$2",
    id,
    imageId,
  );
export const remove = (db, id, imageId) =>
  db.one(
    "delete from product_images where product_id=$1 and id=$2 returning storage_path",
    id,
    imageId,
  );
