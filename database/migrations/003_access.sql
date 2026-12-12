begin;
create function app.create_profile() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into app.profiles(id,full_name) values(new.id,left(coalesce(new.raw_user_meta_data->>'full_name',''),120));
 return new;
end $$;
revoke all on function app.create_profile() from public,anon,authenticated;
create trigger shopsted_signup after insert on auth.users for each row execute function app.create_profile();
insert into app.profiles(id,full_name)
 -- Match new signups even for users who confirm later. Express checks confirmation.
 select id,left(coalesce(raw_user_meta_data->>'full_name',''),120) from auth.users
 on conflict do nothing;

revoke all on all tables in schema app from public,anon,authenticated;
do $$
declare t text;
begin
 for t in select tablename from pg_tables where schemaname='app' loop
  execute format('alter table app.%I enable row level security',t);
  execute format('create policy runtime on app.%I to shopsted_runtime using(true) with check(true)',t);
 end loop;
end $$;
grant select on all tables in schema app to shopsted_runtime;
grant update(full_name,phone,updated_at) on app.profiles to shopsted_runtime;
grant insert,update on app.categories,app.products,app.addresses,app.carts,app.cart_items,app.inventory,app.orders,app.payments,app.shipments to shopsted_runtime;
grant insert on app.product_images,app.order_items,app.tracking_events,app.inventory_movements to shopsted_runtime;
grant delete on app.product_images,app.cart_items,app.addresses to shopsted_runtime;
commit;
