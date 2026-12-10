create table public.payme_orders (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users (id) on delete set null,
  amount integer not null default 1000000 check (amount = 1000000),
  status text not null default 'pending' check (status in ('pending', 'paid', 'cancelled', 'refunded')),
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create index payme_orders_user_idx on public.payme_orders (user_id, created_at desc);

alter table public.payme_orders enable row level security;
revoke all on table public.payme_orders from public, anon, authenticated;
grant select, insert, update on table public.payme_orders to service_role;

create table public.payme_transactions (
  id text primary key check (length(id) between 1 and 64),
  order_id uuid not null unique references public.payme_orders (id) on delete restrict,
  payme_time bigint not null check (payme_time > 0),
  amount integer not null check (amount = 1000000),
  create_time bigint not null check (create_time > 0),
  perform_time bigint not null default 0,
  cancel_time bigint not null default 0,
  state smallint not null default 1 check (state in (1, 2, -1, -2)),
  reason integer,
  created_at timestamptz not null default now()
);

create index payme_transactions_time_idx on public.payme_transactions (payme_time);

alter table public.payme_transactions enable row level security;
revoke all on table public.payme_transactions from public, anon, authenticated;
grant select, insert, update on table public.payme_transactions to service_role;

create function public.complete_payme_transaction(p_transaction_id text, p_perform_time bigint)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_transaction public.payme_transactions%rowtype;
  v_order public.payme_orders%rowtype;
begin
  select * into v_transaction
  from public.payme_transactions
  where id = p_transaction_id
  for update;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if v_transaction.state = 2 then
    return jsonb_build_object('status', 'ok', 'state', 2, 'transaction', v_transaction.id, 'perform_time', v_transaction.perform_time);
  end if;

  if v_transaction.state <> 1 then
    return jsonb_build_object('status', 'invalid_state', 'state', v_transaction.state);
  end if;

  select * into v_order
  from public.payme_orders
  where id = v_transaction.order_id
  for update;

  if not found or v_order.status <> 'pending' or v_order.user_id is null or v_order.amount <> v_transaction.amount then
    return jsonb_build_object('status', 'invalid_order');
  end if;

  update public.payme_transactions
    set state = 2, perform_time = p_perform_time
    where id = p_transaction_id;
  update public.payme_orders
    set status = 'paid', paid_at = now()
    where id = v_order.id;
  insert into public.profiles (id, is_premium)
    values (v_order.user_id, true)
    on conflict (id) do update set is_premium = true;

  return jsonb_build_object('status', 'ok', 'state', 2, 'transaction', v_transaction.id, 'perform_time', p_perform_time);
end;
$$;

revoke all on function public.complete_payme_transaction(text, bigint) from public, anon, authenticated;
grant execute on function public.complete_payme_transaction(text, bigint) to service_role;

create function public.cancel_payme_transaction(p_transaction_id text, p_cancel_time bigint, p_reason integer)
returns jsonb
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_transaction public.payme_transactions%rowtype;
  v_order public.payme_orders%rowtype;
  v_next_state smallint;
begin
  select * into v_transaction
  from public.payme_transactions
  where id = p_transaction_id
  for update;

  if not found then
    return jsonb_build_object('status', 'not_found');
  end if;

  if v_transaction.state = -1 or v_transaction.state = -2 then
    return jsonb_build_object('status', 'ok', 'state', v_transaction.state, 'transaction', v_transaction.id, 'cancel_time', v_transaction.cancel_time);
  end if;

  select * into v_order
  from public.payme_orders
  where id = v_transaction.order_id
  for update;

  if not found then
    return jsonb_build_object('status', 'invalid_order');
  end if;

  v_next_state := case when v_transaction.state = 1 then -1 else -2 end;
  update public.payme_transactions
    set state = v_next_state, cancel_time = p_cancel_time, reason = p_reason
    where id = p_transaction_id;
  update public.payme_orders
    set status = case when v_next_state = -2 then 'refunded' else 'cancelled' end
    where id = v_order.id;

  if v_next_state = -2 and v_order.user_id is not null
     and not exists (
       select 1 from public.payme_transactions t
       join public.payme_orders o on o.id = t.order_id
       where o.user_id = v_order.user_id and t.id <> p_transaction_id and t.state = 2
     )
     and not exists (
       select 1 from public.stripe_checkout_sessions s
       where s.user_id = v_order.user_id
     ) then
    update public.profiles set is_premium = false where id = v_order.user_id;
  end if;

  return jsonb_build_object('status', 'ok', 'state', v_next_state, 'transaction', v_transaction.id, 'cancel_time', p_cancel_time);
end;
$$;

revoke all on function public.cancel_payme_transaction(text, bigint, integer) from public, anon, authenticated;
grant execute on function public.cancel_payme_transaction(text, bigint, integer) to service_role;

create or replace function public.tabrikuz_admin_stats()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with recent as (
    select day, event, locale, category, total
    from public.analytics_daily
    where day >= (now() at time zone 'Asia/Tashkent')::date - 29
  ), all_events as (
    select event, sum(total) as count from public.analytics_daily group by event
  ), date_series as (
    select days.day::date as day,
           coalesce(sum(recent.total) filter (where recent.event = 'page_view'), 0) as views,
           coalesce(sum(recent.total) filter (where recent.event = 'card_generated'), 0) as cards
    from generate_series(
      ((now() at time zone 'Asia/Tashkent')::date - 29)::timestamp,
      (now() at time zone 'Asia/Tashkent')::date::timestamp,
      interval '1 day'
    ) as days(day)
    left join recent on recent.day = days.day::date
    group by days.day
  ), languages as (
    select locale, sum(total) as count
    from recent where event = 'page_view' and locale <> '' group by locale
  ), categories as (
    select category, sum(total) as count
    from recent where event = 'card_generated' and category <> '' group by category
  ), paid_amounts as (
    select currency, amount from public.stripe_checkout_sessions
    union all
    select 'uzs'::text as currency, amount / 100 as amount
    from public.payme_orders where status = 'paid'
  ), revenue as (
    select currency, sum(amount) as total, count(*) as count
    from paid_amounts group by currency
  )
  select jsonb_build_object(
    'members', (select count(*) from public.profiles),
    'premiumMembers', (select count(*) from public.profiles where is_premium),
    'savedCards', (select count(*) from public.saved_cards),
    'events', coalesce((select jsonb_object_agg(event, count) from all_events), '{}'::jsonb),
    'daily', coalesce((select jsonb_agg(to_jsonb(date_series) order by day) from date_series), '[]'::jsonb),
    'locales', coalesce((select jsonb_object_agg(locale, count) from languages), '{}'::jsonb),
    'categories', coalesce((select jsonb_object_agg(category, count) from categories), '{}'::jsonb),
    'revenue', coalesce((select jsonb_agg(to_jsonb(revenue) order by currency) from revenue), '[]'::jsonb)
  );
$$;

revoke all on function public.tabrikuz_admin_stats() from public, anon, authenticated;
grant execute on function public.tabrikuz_admin_stats() to service_role;
