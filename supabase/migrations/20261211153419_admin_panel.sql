create table public.admin_templates (
  id text primary key check (id ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  name_uz text not null check (char_length(btrim(name_uz)) between 2 and 80),
  category text not null check (category in ('birthday', 'wedding', 'holiday', 'gratitude')),
  image_url text,
  image_path text,
  premium boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.admin_templates enable row level security;
revoke all on table public.admin_templates from public, anon, authenticated;
grant select, insert, update, delete on table public.admin_templates to service_role;

create table public.site_settings (
  id boolean primary key default true check (id),
  premium_price_uzs integer not null default 10000 check (premium_price_uzs between 1000 and 10000000),
  site_title text not null default 'TabrikUz — Quvonchni ulashing!' check (char_length(site_title) between 2 and 100),
  site_description text not null default 'Bayramlar uchun shaxsiy tabriknoma yarating va quvonchni ulashing.' check (char_length(site_description) between 10 and 300),
  banner_enabled boolean not null default false,
  banner_text text not null default '' check (char_length(banner_text) <= 180),
  updated_at timestamptz not null default now()
);

alter table public.site_settings enable row level security;
revoke all on table public.site_settings from public, anon, authenticated;
grant select, insert, update on table public.site_settings to service_role;
insert into public.site_settings (id) values (true) on conflict (id) do nothing;

create table public.template_usage_daily (
  day date not null,
  template_id text not null check (template_id ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  total bigint not null default 1 check (total > 0),
  primary key (day, template_id)
);

alter table public.template_usage_daily enable row level security;
revoke all on table public.template_usage_daily from public, anon, authenticated;
grant select, insert, update on table public.template_usage_daily to service_role;

create function public.record_template_usage(p_template_id text)
returns void
language sql
security invoker
set search_path = ''
as $$
  insert into public.template_usage_daily (day, template_id)
  values ((now() at time zone 'Asia/Tashkent')::date, p_template_id)
  on conflict (day, template_id) do update set total = template_usage_daily.total + 1;
$$;
revoke all on function public.record_template_usage(text) from public, anon, authenticated;
grant execute on function public.record_template_usage(text) to service_role;

alter table public.cloud_cards add column shared_at timestamptz;

alter table public.payme_orders drop constraint if exists payme_orders_amount_check;
alter table public.payme_orders add constraint payme_orders_amount_check check (amount between 10000 and 1000000000);
alter table public.payme_transactions drop constraint if exists payme_transactions_amount_check;
alter table public.payme_transactions add constraint payme_transactions_amount_check check (amount between 10000 and 1000000000);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'site-templates', 'site-templates', true, 5000000,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
