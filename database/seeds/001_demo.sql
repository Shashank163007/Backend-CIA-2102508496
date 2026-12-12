begin;
set local search_path=app,pg_catalog;

-- Shopsted demonstration catalogue. Only fill missing records; never reset live stock.
insert into warehouses(code,name,city,state,postal_code)
values ('SHP-DEMO','Shopsted Demo Warehouse','Pune','Maharashtra','411001')
on conflict (code) do nothing;

insert into categories(name,slug) values
  ('Electronics','electronics'),
  ('Fashion','fashion'),
  ('Home & Kitchen','home-kitchen'),
  ('Accessories','accessories'),
  ('Books','books'),
  ('Personal Care','personal-care')
on conflict (slug) do nothing;

create temporary table demo_catalogue (
  sku text primary key, category text, slug text unique, name text,
  price_inr integer, units integer, description text
) on commit drop;
insert into demo_catalogue values
  ('SHP-DEMO-EL01','electronics','wireless-over-ear-headphones','Wireless Over-Ear Headphones',1299,20,
   'Cushioned ear cups, a folding headband and USB-C charging for daily commutes.'),
  ('SHP-DEMO-EL02','electronics','pocket-bluetooth-speaker','Pocket Bluetooth Speaker',999,32,
   'A compact 5 W speaker with a woven grille, wrist loop and rechargeable battery.'),
  ('SHP-DEMO-EL03','electronics','compact-wireless-mouse','Compact Wireless Mouse',549,48,
   'A quiet three-button optical mouse with a scroll wheel and USB nano receiver.'),
  ('SHP-DEMO-EL04','electronics','mechanical-keyboard-68','Mechanical Keyboard 68',3299,14,
   'A compact 68-key layout with tactile switches, two-tone keycaps and a detachable USB-C cable.'),
  ('SHP-DEMO-EL05','electronics','usb-c-power-bank-10000-mah','USB-C Power Bank 10000 mAh',1499,26,
   'A pocket-sized battery pack with two output ports, charge indicators and a short USB-C lead.'),
  ('SHP-DEMO-FA01','fashion','cotton-crew-neck-t-shirt','Cotton Crew Neck T-Shirt',499,65,
   'A regular-fit forest green tee in 180 GSM cotton with a ribbed neckline. Size M.'),
  ('SHP-DEMO-FA02','fashion','indigo-straight-leg-jeans','Indigo Straight Leg Jeans',1699,23,
   'Mid-rise five-pocket denim with contrast stitching and a straight leg. Waist 32 inches.'),
  ('SHP-DEMO-FA03','fashion','rust-pullover-hoodie','Rust Pullover Hoodie',1199,36,
   'Brushed cotton blend with a drawcord hood, ribbed cuffs and a kangaroo pocket. Size L.'),
  ('SHP-DEMO-FA04','fashion','everyday-canvas-sneakers','Everyday Canvas Sneakers',1399,19,
   'Low-top lace-up shoes in natural cotton canvas with a rubber sole. UK size 8.'),
  ('SHP-DEMO-FA05','fashion','striped-cotton-polo','Striped Cotton Polo',849,42,
   'Navy and cream stripes, a soft collar and a two-button placket in breathable cotton. Size M.'),
  ('SHP-DEMO-HK01','home-kitchen','adjustable-desk-lamp','Adjustable Desk Lamp',799,27,
   'A warm white LED reading light with an angled arm, weighted base and inline switch.'),
  ('SHP-DEMO-HK02','home-kitchen','electric-kettle-1-5-l','Electric Kettle 1.5 L',1099,22,
   'A stainless steel 1500 W kettle with a cool-touch handle, lift-off base and auto shut-off.'),
  ('SHP-DEMO-HK03','home-kitchen','stoneware-mug-350-ml','Stoneware Mug 350 ml',349,58,
   'A speckled teal ceramic mug with a wide handle and a glazed interior.'),
  ('SHP-DEMO-HK04','home-kitchen','nonstick-frying-pan-24-cm','Nonstick Frying Pan 24 cm',949,31,
   'An aluminium pan with a low rim and insulated handle for gas and induction hobs.'),
  ('SHP-DEMO-HK05','home-kitchen','acacia-chopping-board','Acacia Chopping Board',599,35,
   'A 32 by 20 cm solid wood preparation board with a hanging hole and rounded edges.'),
  ('SHP-DEMO-AC01','accessories','commuter-backpack-22-l','Commuter Backpack 22 L',1599,21,
   'A navy daypack with a padded 15-inch laptop sleeve, front zip pocket and adjustable straps.'),
  ('SHP-DEMO-AC02','accessories','classic-analog-watch','Classic Analog Watch',1999,13,
   'A 40 mm ivory dial with slim hour markers and a brown leather strap.'),
  ('SHP-DEMO-AC03','accessories','slim-bifold-wallet','Slim Bifold Wallet',699,46,
   'A tan faux leather wallet with six card slots, a full-length note compartment and stitched edges.'),
  ('SHP-DEMO-AC04','accessories','tortoiseshell-sunglasses','Tortoiseshell Sunglasses',899,25,
   'Rounded acetate frames with smoke lenses and a soft drawstring pouch.'),
  ('SHP-DEMO-AC05','accessories','cotton-twill-cap','Cotton Twill Cap',399,49,
   'An olive six-panel cap with a curved peak, embroidered eyelets and an adjustable back strap.'),
  ('SHP-DEMO-BK01','books','pride-and-prejudice','Pride and Prejudice',249,44,
   'Jane Austen''s comedy of manners follows Elizabeth Bennet and Mr Darcy. Unabridged English paperback.'),
  ('SHP-DEMO-BK02','books','the-jungle-book','The Jungle Book',199,38,
   'Rudyard Kipling''s collection of animal stories featuring Mowgli, Baloo and Bagheera. English paperback.'),
  ('SHP-DEMO-BK03','books','the-adventures-of-sherlock-holmes','The Adventures of Sherlock Holmes',299,33,
   'Twelve detective stories by Arthur Conan Doyle, narrated by Dr Watson. English paperback.'),
  ('SHP-DEMO-BK04','books','the-secret-garden','The Secret Garden',229,26,
   'Frances Hodgson Burnett''s story of a hidden garden and an unlikely friendship. English paperback.'),
  ('SHP-DEMO-BK05','books','around-the-world-in-eighty-days','Around the World in Eighty Days',259,29,
   'Jules Verne''s race against time follows Phileas Fogg across continents. English paperback.'),
  ('SHP-DEMO-PC01','personal-care','oat-milk-body-lotion-300-ml','Oat Milk Body Lotion 300 ml',399,57,
   'A light everyday body lotion with oat extract and glycerin in a pump bottle.'),
  ('SHP-DEMO-PC02','personal-care','mint-foaming-face-wash-150-ml','Mint Foaming Face Wash 150 ml',279,63,
   'A fresh mint-scented facial cleanser in a flip-top tube for daily use.'),
  ('SHP-DEMO-PC03','personal-care','bamboo-toothbrush-twin-pack','Bamboo Toothbrush Twin Pack',179,72,
   'Two soft-bristle toothbrushes with smooth bamboo handles and contrasting colour bands.'),
  ('SHP-DEMO-PC04','personal-care','rose-hand-cream-60-ml','Rose Hand Cream 60 ml',219,54,
   'A travel-size tube of rose-scented hand cream with shea butter and a twist cap.'),
  ('SHP-DEMO-PC05','personal-care','neem-wood-comb','Neem Wood Comb',149,68,
   'A pocket-friendly 15 cm comb with rounded, wide-set wooden teeth for detangling.');

insert into products(category_id,sku,slug,name,description,price_paise,specifications)
select c.id,d.sku,d.slug,d.name,d.description,d.price_inr*100,
       '{"catalogue":"Shopsted demonstration catalogue"}'::jsonb
from pg_temp.demo_catalogue d join categories c on c.slug=d.category
on conflict (sku) do nothing;

do $$
begin
  if exists (select from pg_temp.demo_catalogue d join products p using(sku)
             where p.specifications->>'catalogue' is distinct from 'Shopsted demonstration catalogue')
  then raise exception 'Reserved demonstration SKU already in use'; end if;
end $$;

insert into product_images(product_id,storage_path,alt_text,sort_order)
select p.id,p.id::text||'/'||d.sku||'.webp',d.name||' - product illustration',0
from pg_temp.demo_catalogue d join products p using(sku)
on conflict (product_id,sort_order) do nothing;

with stock as (
  insert into inventory(product_id,warehouse_id,physical_quantity)
  select p.id,w.id,d.units from pg_temp.demo_catalogue d
  join products p using(sku) cross join warehouses w where w.code='SHP-DEMO'
  on conflict (product_id,warehouse_id) do nothing returning id,physical_quantity
)
insert into inventory_movements(inventory_id,kind,physical_delta,reserved_delta,reason)
select id,'adjust',physical_quantity,0,'Demo opening balance' from stock;
commit;
