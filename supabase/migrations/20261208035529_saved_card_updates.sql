alter table public.saved_cards add column updated_at timestamptz;

update public.saved_cards set updated_at = created_at;

alter table public.saved_cards
  alter column updated_at set default now(),
  alter column updated_at set not null;

drop index public.saved_cards_user_recent_idx;
create index saved_cards_user_recent_idx
  on public.saved_cards (user_id, updated_at desc, id desc);

grant update (template_id, occasion, recipient, sender, message, locale)
  on public.saved_cards to authenticated;

create policy "Update own saved cards" on public.saved_cards
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create function tabrikuz_private.touch_saved_card()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := greatest(old.updated_at, clock_timestamp());
  return new;
end;
$$;

revoke all on function tabrikuz_private.touch_saved_card() from public, anon, authenticated;

create trigger tabrikuz_touch_saved_card
  before update of template_id, occasion, recipient, sender, message, locale
  on public.saved_cards
  for each row
  when (
    row(old.template_id, old.occasion, old.recipient, old.sender, old.message, old.locale)
      is distinct from
    row(new.template_id, new.occasion, new.recipient, new.sender, new.message, new.locale)
  )
  execute function tabrikuz_private.touch_saved_card();
