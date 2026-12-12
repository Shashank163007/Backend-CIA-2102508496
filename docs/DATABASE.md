# MVP database contract

The runner keeps migration checksums and timestamps in shopsted_ops.history, separate from the 15 private application tables. Both existing and new Auth users receive customer profiles regardless of confirmation time. Express requires confirmed email before granting access.
Supersedes 24-table proposal. 15 core application tables + 3 optional P1 tables. Supabase auth.users managed separately. All IDs UUID default gen_random_uuid except where stated. NOT NULL unless marked nullable; timestamps timestamptz default now. Use private schema `app`; no client Data API access. Prices integer paise (bigint with safe application bounds); quantities integer. Use migrations with explicit constraints and indexes.

| Table | Fields (besides id) | Constraints |
|---|---|---|
| profiles | id references auth.users, full_name, phone nullable, role, account_status, created_at, updated_at | role customer/admin default customer; active/suspended; no user role mutation |
| categories | name, slug, is_active, created_at | unique slug |
| products | category_id, sku, slug, name, brand nullable, description, specifications jsonb, price_paise, original_price_paise nullable, is_active, created_at, updated_at | unique sku/slug; nonnegative prices; original >= current |
| product_images | product_id, storage_path, alt_text, sort_order | unique product/sort_order |
| addresses | user_id, recipient_name, phone, line1, line2 nullable, city, state, postal_code, created_at | 6-digit PIN; ownership |
| carts | user_id, updated_at | unique user |
| cart_items | cart_id, product_id, quantity | unique cart/product; qty > 0 |
| warehouses | code, name, city, state, postal_code, is_active | unique code |
| inventory | product_id, warehouse_id, physical_quantity, reserved_quantity, low_stock_threshold, updated_at | unique product/warehouse; 0 <= reserved <= physical; available = physical-reserved |
| orders | user_id, warehouse_id, order_number, shipping_address jsonb, status, subtotal_paise, shipping_paise, total_paise, delivery_type, idempotency_key, request_hash, created_at, updated_at | unique order_number and user/idempotency_key; total = subtotal+shipping |
| order_items | order_id, product_id, product_name, sku, quantity, unit_price_paise | qty > 0; unique order/product; price snapshot |
| payments | order_id, method, status, amount_paise, paid_at nullable | unique order; COD only |
| shipments | order_id, tracking_id, current_status, current_location nullable, estimated_delivery date, delivered_at nullable, created_at, updated_at | unique order and tracking_id |
| inventory_movements | inventory_id, order_item_id nullable, actor_id nullable, kind, physical_delta, reserved_delta, reason, created_at | append only, adjust/reserve/release/dispatch |
| tracking_events | shipment_id, status, location nullable, public_message, internal_remarks nullable, updated_by nullable, event_time | append only; chronological index |

P1 tables: wishlist_items(id,user_id,product_id,created_at; unique user/product); notifications(id,user_id,title,message,order_id nullable,is_read,created_at); audit_logs(id,actor_id,action,entity_type,entity_id,created_at,details jsonb). Thus 15 P0 + 3 P1 = 18 application tables. Delivery agent management deferred unless time permits; no fake assignment controls. 

FKs: user_id -> profiles; category_id -> categories; product_id -> products; cart_id -> carts; warehouse_id -> warehouses; order_id -> orders; shipment_id -> shipments; inventory_id -> inventory; order_item_id -> order_items; actor_id/updated_by -> profiles. All historical records restrict deletion; deactivate products/categories/warehouses instead. Cart items may cascade from cart; never cascade delete order histories. Profile lifecycle: trigger from auth.users insert (fixed customer role, hardened search_path) or idempotent server provisioning after verified login; choose trigger, backfill existing verified users, never trust metadata role. Admin promoted out of band by operator only. 

Indexes: order(user_id,created_at), product(category_id,is_active), shipment(current_status,updated_at), tracking_events(shipment_id,event_time,id), inventory movements(inventory_id,created_at), all other frequently queried FKs. Partial unique/default address optional. Use explicit CHECK constraints for status vocabularies in API.md. Do not store passwords or OTPs.

Checkout: lock cart row (all cart mutations lock it too), check idempotency first and again after lock, validate address owner and products, select one warehouse able to fulfil all items, lock inventory rows ordered by product ID, recompute prices, reserve stock, insert order/items/payment/shipment/initial event/movements and clear cart atomically. Replay same key+payload returns original order; changed payload gives 409. Cancellation before dispatch releases reservations once; dispatch reduces physical and reserved stock once. Failed delivery/return does not restock automatically; inspect and adjust manually. Mark COD paid only through admin delivery confirmation with explicit cash-received flag, atomically with delivered state. No delete of tracking history.
