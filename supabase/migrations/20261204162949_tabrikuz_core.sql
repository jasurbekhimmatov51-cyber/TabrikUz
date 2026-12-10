create schema if not exists tabrikuz_private;
revoke all on schema tabrikuz_private from public, anon, authenticated;

create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  is_premium boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
revoke all on table public.profiles from public, anon, authenticated;
grant select on table public.profiles to authenticated;
grant select, insert, update, delete on table public.profiles to service_role;

create policy "Read own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = id);

create function tabrikuz_private.create_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, created_at) values (new.id, coalesce(new.created_at, now()))
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke all on function tabrikuz_private.create_profile() from public, anon, authenticated;

create trigger tabrikuz_create_profile
  after insert on auth.users
  for each row execute function tabrikuz_private.create_profile();

insert into public.profiles (id, created_at)
select id, coalesce(created_at, now()) from auth.users
on conflict (id) do nothing;

create table public.saved_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  template_id text not null check (template_id ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  occasion text not null check (occasion ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  recipient text not null default '' check (char_length(recipient) <= 80),
  sender text not null default '' check (char_length(sender) <= 80),
  message text not null check (char_length(btrim(message)) between 1 and 1000),
  locale text not null check (locale in ('uz', 'ru', 'en')),
  created_at timestamptz not null default now()
);

create index saved_cards_user_recent_idx on public.saved_cards (user_id, created_at desc);

alter table public.saved_cards enable row level security;
revoke all on table public.saved_cards from public, anon, authenticated;
grant select, insert (user_id, template_id, occasion, recipient, sender, message, locale), delete on table public.saved_cards to authenticated;
grant select on table public.saved_cards to service_role;

create policy "Read own saved cards" on public.saved_cards
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Insert own saved cards" on public.saved_cards
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Delete own saved cards" on public.saved_cards
  for delete to authenticated using ((select auth.uid()) = user_id);

create table public.analytics_daily (
  day date not null,
  event text not null check (event in ('page_view', 'card_generated', 'image_download', 'video_download', 'card_shared')),
  locale text not null default '' check (locale in ('', 'uz', 'ru', 'en')),
  category text not null default '' check (
    category in ('', 'birthday', 'wedding', 'holiday', 'gratitude', 'anniversary', 'love', 'friendship', 'achievement', 'general')
  ),
  total bigint not null default 1 check (total > 0),
  primary key (day, event, locale, category)
);

alter table public.analytics_daily enable row level security;
revoke all on table public.analytics_daily from public, anon, authenticated;
grant select, insert, update on table public.analytics_daily to service_role;

create function public.record_analytics_event(p_event text, p_locale text, p_category text)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.analytics_daily (day, event, locale, category)
  values (
    (now() at time zone 'Asia/Tashkent')::date,
    p_event,
    p_locale,
    case
      when p_category in ('', 'birthday', 'wedding', 'holiday', 'gratitude', 'anniversary', 'love', 'friendship', 'achievement') then p_category
      else 'general'
    end
  )
  on conflict (day, event, locale, category) do update set total = analytics_daily.total + 1;
$$;

revoke all on function public.record_analytics_event(text, text, text) from public, anon, authenticated;
grant execute on function public.record_analytics_event(text, text, text) to service_role;

create table public.generation_quota (
  day date primary key,
  minute_bucket timestamptz not null,
  day_count integer not null check (day_count between 1 and 240),
  minute_count integer not null check (minute_count between 1 and 20)
);

alter table public.generation_quota enable row level security;
revoke all on table public.generation_quota from public, anon, authenticated;
grant select, insert, update on table public.generation_quota to service_role;

create function public.take_generation_slot()
returns boolean
language sql
security invoker
set search_path = ''
as $$
  with changed as (
    insert into public.generation_quota (day, minute_bucket, day_count, minute_count)
    values ((now() at time zone 'UTC')::date, date_trunc('minute', now()), 1, 1)
    on conflict (day) do update set
      minute_bucket = excluded.minute_bucket,
      day_count = generation_quota.day_count + 1,
      minute_count = case
        when generation_quota.minute_bucket = excluded.minute_bucket then generation_quota.minute_count + 1
        else 1
      end
    where generation_quota.day_count < 240
      and (generation_quota.minute_bucket <> excluded.minute_bucket or generation_quota.minute_count < 20)
    returning true
  )
  select exists (select from changed);
$$;

revoke all on function public.take_generation_slot() from public, anon, authenticated;
grant execute on function public.take_generation_slot() to service_role;

create table public.stripe_checkout_sessions (
  id text primary key check (id ~ '^cs_[A-Za-z0-9_]{6,248}$'),
  user_id uuid references auth.users (id) on delete set null,
  amount integer not null check (amount >= 0),
  currency text not null check (currency ~ '^[a-z]{3}$'),
  created_at timestamptz not null default now()
);

create index stripe_checkout_sessions_user_idx on public.stripe_checkout_sessions (user_id);

alter table public.stripe_checkout_sessions enable row level security;
revoke all on table public.stripe_checkout_sessions from public, anon, authenticated;
grant select, insert on table public.stripe_checkout_sessions to service_role;

create function public.grant_stripe_premium(p_user_id uuid, p_session_id text, p_amount integer, p_currency text)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
begin
  insert into public.stripe_checkout_sessions (id, user_id, amount, currency)
  values (p_session_id, p_user_id, p_amount, p_currency)
  on conflict (id) do nothing;

  if not found then
    return false;
  end if;

  insert into public.profiles (id, is_premium)
  values (p_user_id, true)
  on conflict (id) do update set is_premium = true;

  return true;
end;
$$;

revoke all on function public.grant_stripe_premium(uuid, text, integer, text) from public, anon, authenticated;
grant execute on function public.grant_stripe_premium(uuid, text, integer, text) to service_role;

create function public.tabrikuz_admin_stats()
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
  ), revenue as (
    select currency, sum(amount) as total, count(*) as count
    from public.stripe_checkout_sessions group by currency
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
