begin;
set local search_path=app,pg_catalog;
insert into warehouses(code,name,city,state,postal_code) values('SHP-DEMO','Shopsted Demo Warehouse','Pune','Maharashtra','411001') on conflict do nothing;
insert into categories(name,slug) values('Demo Audio','demo-audio'),('Demo Home','demo-home') on conflict do nothing;
insert into products(category_id,sku,slug,name,description,price_paise)
 select id,'SHP-DEMO-1','demo-headphones','Demo Headphones','Shopsted demonstration catalogue',129900 from categories where slug='demo-audio'
 union all select id,'SHP-DEMO-2','demo-lamp','Demo Desk Lamp','Shopsted demonstration catalogue',79900 from categories where slug='demo-home'
 on conflict do nothing;
with stock as (
 insert into inventory(product_id,warehouse_id,physical_quantity)
 select p.id,w.id,20 from products p cross join warehouses w where w.code='SHP-DEMO' and p.sku in ('SHP-DEMO-1','SHP-DEMO-2')
 on conflict do nothing returning id
)
insert into inventory_movements(inventory_id,kind,physical_delta,reserved_delta,reason)
 select id,'adjust',20,0,'Demo opening balance' from stock;
commit;
