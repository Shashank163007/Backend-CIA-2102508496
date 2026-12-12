begin;

-- Keep recipients and order details out of the queue. Resolve them when claimed.
create table shopsted_ops.email_outbox (
  id bigint generated always as identity primary key,
  user_id uuid not null,
  order_id uuid,
  event_id uuid unique,
  kind text not null,
  created_at timestamptz not null default clock_timestamp(),
  available_at timestamptz not null default now(),
  attempts smallint not null default 0 check (attempts between 0 and 5),
  lease uuid,
  state text not null default 'pending' check (state in ('pending','sent','failed','skipped')),
  finished_at timestamptz,
  check ((kind='welcome' and order_id is null and event_id is null)
      or (kind<>'welcome' and order_id is not null and event_id is not null))
);
create unique index email_welcome_once on shopsted_ops.email_outbox(user_id) where kind='welcome';
create index email_due on shopsted_ops.email_outbox(available_at,id) where state='pending';
create index email_order_queue on shopsted_ops.email_outbox(order_id,id) where state='pending';
alter table shopsted_ops.email_outbox enable row level security;
revoke all on shopsted_ops.email_outbox from public, anon, authenticated, shopsted_runtime;

create function shopsted_ops.enqueue_welcome() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if new.email_confirmed_at is not null and (tg_op='INSERT' or old.email_confirmed_at is null) then
    insert into shopsted_ops.email_outbox(user_id,kind) values(new.id,'welcome')
    on conflict do nothing;
  end if;
  return new;
end $$;
create trigger shopsted_welcome after insert or update of email_confirmed_at on auth.users
for each row execute function shopsted_ops.enqueue_welcome();

create function shopsted_ops.enqueue_shipment() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into shopsted_ops.email_outbox(user_id,order_id,event_id,kind)
  select o.user_id,o.id,new.id,new.status
  from app.shipments s join app.orders o on o.id=s.order_id
  where s.id=new.shipment_id and s.current_status=new.status
  on conflict do nothing;
  return new;
end $$;
create trigger shopsted_shipment_mail after insert on app.tracking_events
for each row when (new.status in ('order_placed','confirmed','packed','shipped',
  'out_for_delivery','delivered','cancelled','delayed','failed_attempt','returned_to_sender'))
execute function shopsted_ops.enqueue_shipment();

-- Only the restricted server can claim a due job. A lease protects concurrent workers.
create function app.claim_email() returns jsonb
language plpgsql security definer set search_path='' as $$
declare
  job shopsted_ops.email_outbox%rowtype;
  recipient text;
  details jsonb;
begin
  update shopsted_ops.email_outbox set state='failed',finished_at=now(),lease=null
    where state='pending' and attempts=5 and available_at<=now();

  select q.* into job from shopsted_ops.email_outbox q
  where q.state='pending' and q.available_at<=now() and q.attempts<5
    and not exists (select from shopsted_ops.email_outbox older
      where older.order_id=q.order_id and older.id<q.id and older.state='pending')
  order by q.available_at,q.id limit 1 for update of q skip locked;
  if not found then return null; end if;

  update shopsted_ops.email_outbox set attempts=attempts+1,
    lease=gen_random_uuid(),available_at=now()+interval '5 minutes'
    where id=job.id returning * into job;

  select u.email into recipient from auth.users u join app.profiles p on p.id=u.id
    where u.id=job.user_id and u.email_confirmed_at is not null and p.account_status='active';

  if job.order_id is not null then
    select jsonb_build_object('orderNumber',o.order_number,'trackingId',s.tracking_id,
      'estimatedDelivery',s.estimated_delivery,'totalPaise',o.total_paise,
      'shippingPaise',o.shipping_paise,'items',case when job.kind='order_placed' then
        (select jsonb_agg(jsonb_build_object('name',i.product_name,'quantity',i.quantity,
          'unitPricePaise',i.unit_price_paise) order by i.id)
         from app.order_items i where i.order_id=o.id) end)
    into details from app.orders o join app.shipments s on s.order_id=o.id
    where o.id=job.order_id and o.user_id=job.user_id;
  end if;
  return jsonb_build_object('id',job.id::text,'lease',job.lease,'kind',job.kind,'lastAttempt',job.attempts=5,
    'recipient',recipient,'order',details);
end $$;

create function app.finish_email(job_id bigint,claim uuid,outcome text) returns boolean
language plpgsql security definer set search_path='' as $$
begin
  if outcome is null or outcome not in ('sent','retry','failed','skipped') then return false; end if;
  update shopsted_ops.email_outbox set
    state=case when outcome<>'retry' then outcome when attempts>=5 then 'failed' else 'pending' end,
    finished_at=case when outcome='retry' and attempts<5 then null else now() end,
    available_at=now()+interval '1 minute'*power(4,attempts-1),lease=null
  where id=job_id and lease=claim and state='pending';
  return found;
end $$;

revoke all on function shopsted_ops.enqueue_welcome(),shopsted_ops.enqueue_shipment(),
  app.claim_email(),app.finish_email(bigint,uuid,text) from public,anon,authenticated;
grant execute on function app.claim_email(),app.finish_email(bigint,uuid,text) to shopsted_runtime;
commit;
