-- Execute in a fresh PostgreSQL database (or Supabase SQL Editor).
-- Server connection only. Never put DATABASE_URL in the browser.
begin;
create schema if not exists tabrikuz;
revoke all on schema tabrikuz from public;
create table if not exists tabrikuz.cards (
  slug varchar(12) primary key check (slug ~ '^[A-Za-z0-9_-]{12}$'),
  sender varchar(40) not null check (char_length(trim(sender)) between 1 and 40),
  recipient varchar(40) not null check (char_length(trim(recipient)) between 1 and 40),
  message varchar(500) not null check (char_length(trim(message)) between 1 and 500),
  theme text not null check (theme in ('aurora','midnight','gold','rose')),
  show_name_in_preview boolean not null default false,
  delete_hash char(64) not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '30 days')
);
create index if not exists cards_expiry_idx on tabrikuz.cards(expires_at);
create table if not exists tabrikuz.rate_limits (
  bucket bigint not null,
  scope text not null,
  count integer not null default 1 check (count > 0),
  primary key (bucket, scope)
);
alter table tabrikuz.cards enable row level security;
alter table tabrikuz.rate_limits enable row level security;
revoke all on all tables in schema tabrikuz from public;
commit;
-- Database owner can access these tables server-side. If using a dedicated DB
-- role instead, grant only needed access and explicitly configure RLS policies.
-- Run a daily maintenance job, e.g. in the SQL editor or an external scheduler:
-- delete from tabrikuz.cards where expires_at <= now();
-- delete from tabrikuz.rate_limits where bucket < floor(extract(epoch from now())/60)-1440;
