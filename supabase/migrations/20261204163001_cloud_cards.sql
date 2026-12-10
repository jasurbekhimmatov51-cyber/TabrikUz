create table public.cloud_cards (
  id text primary key check (id ~ '^[A-Za-z0-9_-]{22}$'),
  owner_id uuid not null references auth.users (id) on delete cascade,
  locale text not null check (locale in ('uz', 'ru', 'en')),
  template_id text not null check (template_id ~ '^[a-z0-9][a-z0-9_-]{0,63}$'),
  recipient text not null default '' check (char_length(recipient) <= 80),
  sender text not null default '' check (char_length(sender) <= 80),
  message text not null check (char_length(message) between 1 and 1800),
  opens_at timestamptz,
  invite_hash text check (invite_hash ~ '^[a-f0-9]{64}$'),
  activity text check (activity in ('cake', 'game')),
  photo_path text,
  music_path text,
  voice_path text,
  created_at timestamptz not null default now()
);
create index cloud_cards_owner_created_idx on public.cloud_cards (owner_id, created_at desc);

create table public.cloud_card_contributions (
  id bigserial primary key,
  card_id text not null references public.cloud_cards (id) on delete cascade,
  sender text not null check (char_length(sender) between 1 and 80),
  message text not null check (char_length(message) between 1 and 500),
  created_at timestamptz not null default now()
);
create index cloud_card_contributions_card_idx on public.cloud_card_contributions (card_id, id);

alter table public.cloud_cards enable row level security;
alter table public.cloud_card_contributions enable row level security;
revoke all on public.cloud_cards, public.cloud_card_contributions from public, anon, authenticated;
revoke all on sequence public.cloud_card_contributions_id_seq from public, anon, authenticated;
grant select, insert, delete on public.cloud_cards to service_role;
grant select, insert on public.cloud_card_contributions to service_role;
grant usage, select on sequence public.cloud_card_contributions_id_seq to service_role;

create function public.create_cloud_card(p_card jsonb)
returns boolean
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_card public.cloud_cards := pg_catalog.jsonb_populate_record(null::public.cloud_cards, p_card);
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('cloud_cards:' || v_card.owner_id::text, 0));
  if (
    select count(*) from public.cloud_cards c
    where c.owner_id = v_card.owner_id and c.created_at > now() - interval '1 day'
  ) >= 10 or (
    select count(*) from public.cloud_cards c where c.owner_id = v_card.owner_id
  ) >= 100 then
    return false;
  end if;

  insert into public.cloud_cards (
    id, owner_id, locale, template_id, recipient, sender, message, opens_at,
    invite_hash, activity, photo_path, music_path, voice_path
  ) values (
    v_card.id, v_card.owner_id, v_card.locale, v_card.template_id, v_card.recipient,
    v_card.sender, v_card.message, v_card.opens_at, v_card.invite_hash,
    v_card.activity, v_card.photo_path, v_card.music_path, v_card.voice_path
  );
  return true;
end;
$$;

create function public.append_cloud_card_contribution(
  p_card_id text, p_invite_hash text, p_sender text, p_message text
)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  v_card public.cloud_cards;
begin
  select c.* into v_card from public.cloud_cards c where c.id = p_card_id for update;
  if v_card.id is null or v_card.invite_hash is null
    or v_card.invite_hash is distinct from p_invite_hash then
    return 'invalid_invite';
  end if;
  if v_card.opens_at is not null and v_card.opens_at <= pg_catalog.clock_timestamp() then
    return 'closed';
  end if;
  if exists (
    select 1 from public.cloud_card_contributions c
    where c.card_id = p_card_id and c.sender = p_sender and c.message = p_message
  ) then
    return 'added';
  end if;
  if (select count(*) from public.cloud_card_contributions c where c.card_id = p_card_id) >= 16 then
    return 'limit_reached';
  end if;

  insert into public.cloud_card_contributions (card_id, sender, message)
  values (p_card_id, p_sender, p_message);
  return 'added';
end;
$$;

-- The server alone has direct access. Its RPCs enforce quotas inside the transaction.
revoke all on function public.create_cloud_card(jsonb) from public, anon, authenticated;
revoke all on function public.append_cloud_card_contribution(text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_cloud_card(jsonb) to service_role;
grant execute on function public.append_cloud_card_contribution(text, text, text, text) to service_role;
-- SELECT FOR UPDATE in the invoker RPC requires UPDATE privilege.
grant update on public.cloud_cards to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'greeting-media', 'greeting-media', false, 3000000,
  array[
    'image/jpeg', 'image/png', 'image/webp',
    'audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/webm', 'audio/wav'
  ]
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;
