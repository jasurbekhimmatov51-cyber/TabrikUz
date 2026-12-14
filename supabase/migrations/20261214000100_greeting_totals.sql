create table public.greeting_totals (
  event text primary key check(event in ('created','viewed')),
  total bigint not null default 0
);
alter table public.greeting_totals enable row level security;
revoke all on public.greeting_totals from anon, authenticated, public;
create function public.greeting_summary(action text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if action in ('created','viewed') then
    insert into public.greeting_totals as t(event,total) values(action,1)
      on conflict(event) do update set total=t.total+1;
  end if;
  return (select jsonb_build_object('created',coalesce(max(total) filter(where event='created'),0),
    'viewed',coalesce(max(total) filter(where event='viewed'),0)) from public.greeting_totals);
end;
$$;
revoke all on function public.greeting_summary(text) from public;
grant execute on function public.greeting_summary(text) to anon, authenticated;