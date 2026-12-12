begin;
set local search_path=app,pg_catalog;
create table profiles (
 id uuid primary key references auth.users,
 full_name text not null, phone text,
 role text not null default 'customer' check(role in ('customer','admin')),
 account_status text not null default 'active' check(account_status in ('active','suspended')),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table categories (
 id uuid primary key default gen_random_uuid(), name text not null, slug text unique not null, is_active boolean not null default true, created_at timestamptz not null default now());
create table products (
 id uuid primary key default gen_random_uuid(), category_id uuid not null references categories, sku text unique not null, slug text unique not null,
 name text not null, brand text, description text not null, specifications jsonb not null default '{}',
 price_paise bigint not null check(price_paise between 0 and 1000000000),
 original_price_paise bigint check(original_price_paise between price_paise and 1000000000),
 is_active boolean not null default true, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table product_images (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references products, storage_path text unique not null, alt_text text not null,
 sort_order integer not null, unique(product_id,sort_order));
create table addresses (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles, recipient_name text not null, phone text not null,
 line1 text not null, line2 text, city text not null,state text not null, postal_code text not null check(postal_code ~ '^[0-9]{6}$'), created_at timestamptz not null default now());
create table carts (id uuid primary key default gen_random_uuid(), user_id uuid unique not null references profiles, updated_at timestamptz not null default now());
create table cart_items (
 id uuid primary key default gen_random_uuid(), cart_id uuid not null references carts on delete cascade, product_id uuid not null references products,
 quantity integer not null check(quantity between 1 and 999), unique(cart_id,product_id));
create table warehouses (
 id uuid primary key default gen_random_uuid(), code text unique not null, name text not null, city text not null, state text not null,
 postal_code text not null check(postal_code ~ '^[0-9]{6}$'), is_active boolean not null default true);
create table inventory (
 id uuid primary key default gen_random_uuid(), product_id uuid not null references products, warehouse_id uuid not null references warehouses,
 physical_quantity integer not null default 0, reserved_quantity integer not null default 0,
 low_stock_threshold integer not null default 5 check(low_stock_threshold>=0), updated_at timestamptz not null default now(),
 check(reserved_quantity between 0 and physical_quantity), unique(product_id,warehouse_id));
create table orders (
 id uuid primary key default gen_random_uuid(), user_id uuid not null references profiles, warehouse_id uuid not null references warehouses,
 order_number text unique not null, shipping_address jsonb not null,
 status text not null check(status in ('placed','confirmed','processing','fulfilled','cancelled','returned')),
 subtotal_paise bigint not null check(subtotal_paise>=0), shipping_paise bigint not null check(shipping_paise>=0),
 total_paise bigint not null check(total_paise=subtotal_paise+shipping_paise),
 delivery_type text not null check(delivery_type in ('standard','express')), idempotency_key uuid not null,
 request_hash text not null, created_at timestamptz not null default now(), updated_at timestamptz not null default now(), unique(user_id,idempotency_key));
create table order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references orders, product_id uuid not null references products,
 product_name text not null, sku text not null, quantity integer not null check(quantity>0),
 unit_price_paise bigint not null check(unit_price_paise>=0), unique(order_id,product_id));
create table payments (
 id uuid primary key default gen_random_uuid(), order_id uuid unique not null references orders, method text not null check(method='cod'),
 status text not null check(status in ('pending','paid','cancelled')), amount_paise bigint not null check(amount_paise>=0),
 paid_at timestamptz, check((status='paid')=(paid_at is not null)));
create domain shipment_state as text check(value in ('order_placed','confirmed','packed','shipped','in_transit','reached_hub','out_for_delivery','delivered','delayed','failed_attempt','returned_to_sender','cancelled'));
create table shipments (
 id uuid primary key default gen_random_uuid(), order_id uuid unique not null references orders, tracking_id text unique not null,
 current_status shipment_state not null, current_location text, estimated_delivery date not null,
 delivered_at timestamptz, created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table tracking_events (
 id uuid primary key default gen_random_uuid(), shipment_id uuid not null references shipments, status shipment_state not null, location text,
 public_message text not null, internal_remarks text, updated_by uuid references profiles, event_time timestamptz not null default clock_timestamp());
create table inventory_movements (
 id uuid primary key default gen_random_uuid(), inventory_id uuid not null references inventory, order_item_id uuid references order_items,
 actor_id uuid references profiles, kind text not null check(kind in ('adjust','reserve','release','dispatch')),
 physical_delta integer not null, reserved_delta integer not null, reason text not null, created_at timestamptz not null default now());
create index on addresses(user_id);
create index on products(category_id,is_active);
create index on cart_items(product_id);
create index on inventory(warehouse_id);
create index on orders(user_id,created_at);
create index on orders(warehouse_id);
create index on order_items(product_id);
create index on shipments(current_status,updated_at);
create index on tracking_events(shipment_id,event_time,id);
create index on inventory_movements(inventory_id,created_at);
create index on inventory_movements(order_item_id);
commit;
