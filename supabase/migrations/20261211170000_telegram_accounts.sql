create table public.telegram_users (
  telegram_id text primary key check (telegram_id ~ '^[1-9][0-9]{0,19}$'),
  username text,
  first_name text not null check (char_length(first_name) between 1 and 80),
  last_name text,
  photo_url text,
  is_premium boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.telegram_sessions (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  telegram_id text not null references public.telegram_users(telegram_id) on delete cascade,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index telegram_sessions_expiry_idx on public.telegram_sessions (expires_at);

create table public.telegram_saved_cards (
  id uuid primary key default gen_random_uuid(),
  telegram_id text not null references public.telegram_users(telegram_id) on delete cascade,
  template_id text not null check (template_id ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  occasion text not null check (occasion ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  recipient text not null default '' check (char_length(recipient) <= 80),
  sender text not null default '' check (char_length(sender) <= 80),
  message text not null check (char_length(btrim(message)) between 1 and 1000),
  locale text not null check (locale in ('uz', 'ru', 'en')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index telegram_saved_cards_user_recent_idx on public.telegram_saved_cards (telegram_id, updated_at desc);

alter table public.telegram_users enable row level security;
alter table public.telegram_sessions enable row level security;
alter table public.telegram_saved_cards enable row level security;
revoke all on table public.telegram_users, public.telegram_sessions, public.telegram_saved_cards from public, anon, authenticated;
grant select, insert, update, delete on table public.telegram_users, public.telegram_sessions, public.telegram_saved_cards to service_role;
