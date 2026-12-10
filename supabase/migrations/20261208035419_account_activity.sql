create table public.account_activity (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  event text not null check (event in ('card_generated', 'image_download', 'video_download', 'card_shared', 'card_saved')),
  locale text check (locale in ('uz', 'ru', 'en')),
  category text check (category in ('birthday', 'wedding', 'holiday', 'gratitude', 'anniversary', 'love', 'friendship', 'achievement', 'general')),
  created_at timestamptz not null default clock_timestamp()
);

create index account_activity_user_recent_idx on public.account_activity (user_id, created_at desc, id desc);

alter table public.account_activity enable row level security;
revoke all on table public.account_activity from public, anon, authenticated;
revoke all on sequence public.account_activity_id_seq from public, anon, authenticated;
grant select on table public.account_activity to authenticated;
grant select, insert, delete on table public.account_activity to service_role;
grant usage on sequence public.account_activity_id_seq to service_role;

create policy "Read own activity" on public.account_activity
  for select to authenticated using ((select auth.uid()) = user_id);

create function public.record_account_activity(p_user_id uuid, p_event text, p_locale text, p_category text)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('account_activity:' || p_user_id::text, 0));
  insert into public.account_activity (user_id, event, locale, category)
  values (
    p_user_id,
    p_event,
    p_locale,
    case
      when p_category is null then null
      when p_category in ('birthday', 'wedding', 'holiday', 'gratitude', 'anniversary', 'love', 'friendship', 'achievement', 'general') then p_category
      else 'general'
    end
  );

  delete from public.account_activity where id in (
    select activity.id
    from public.account_activity activity
    where activity.user_id = p_user_id
    order by activity.created_at desc, activity.id desc
    offset 200
  );
end;
$$;

revoke all on function public.record_account_activity(uuid, text, text, text) from public, anon, authenticated;
grant execute on function public.record_account_activity(uuid, text, text, text) to service_role;
