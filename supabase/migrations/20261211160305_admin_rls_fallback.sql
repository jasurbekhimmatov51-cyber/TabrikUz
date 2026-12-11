create or replace function public.tabrikuz_is_admin()
returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false);
$$;
revoke all on function public.tabrikuz_is_admin() from public, anon;
grant execute on function public.tabrikuz_is_admin() to authenticated;

grant select on public.admin_templates to anon, authenticated;
grant insert, update, delete on public.admin_templates to authenticated;
create policy "Public reads active templates" on public.admin_templates
  for select to anon, authenticated using (active or public.tabrikuz_is_admin());
create policy "Admins manage templates" on public.admin_templates
  for all to authenticated using (public.tabrikuz_is_admin()) with check (public.tabrikuz_is_admin());

grant select on public.site_settings to anon, authenticated;
grant insert, update, delete on public.site_settings to authenticated;
create policy "Public reads site settings" on public.site_settings for select to anon, authenticated using (id);
create policy "Admins manage site settings" on public.site_settings
  for all to authenticated using (public.tabrikuz_is_admin()) with check (public.tabrikuz_is_admin());

grant select on public.profiles to authenticated;
grant update (is_premium) on public.profiles to authenticated;
create policy "Admins read profiles" on public.profiles for select to authenticated using (public.tabrikuz_is_admin());
create policy "Admins update premium status" on public.profiles for update to authenticated
  using (public.tabrikuz_is_admin()) with check (public.tabrikuz_is_admin());

grant select on public.saved_cards to authenticated;
create policy "Admins read saved greetings" on public.saved_cards for select to authenticated using (public.tabrikuz_is_admin());

grant select on public.cloud_cards to authenticated;
grant delete on public.cloud_cards to authenticated;
create policy "Admins read cloud greetings" on public.cloud_cards for select to authenticated using (public.tabrikuz_is_admin());
create policy "Admins delete cloud greetings" on public.cloud_cards for delete to authenticated using (public.tabrikuz_is_admin());

grant select on public.analytics_daily to authenticated;
create policy "Admins read analytics" on public.analytics_daily for select to authenticated using (public.tabrikuz_is_admin());
grant select on public.template_usage_daily to authenticated;
create policy "Admins read template usage" on public.template_usage_daily for select to authenticated using (public.tabrikuz_is_admin());

grant select on public.stripe_checkout_sessions, public.payme_orders to authenticated;
create policy "Admins read checkout sessions" on public.stripe_checkout_sessions for select to authenticated using (public.tabrikuz_is_admin());
create policy "Admins read payment orders" on public.payme_orders for select to authenticated using (public.tabrikuz_is_admin());

create or replace function public.tabrikuz_admin_users()
returns table (id uuid, email text, created_at timestamptz, premium boolean)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.tabrikuz_is_admin() then
    raise exception using errcode = '42501', message = 'administrator access required';
  end if;
  return query
    select u.id, coalesce(u.email, ''), u.created_at, coalesce(p.is_premium, false)
    from auth.users as u
    left join public.profiles as p on p.id = u.id
    where not coalesce((u.raw_app_meta_data ->> 'provider') = 'anonymous', false)
    order by u.created_at desc
    limit 200;
end;
$$;
revoke all on function public.tabrikuz_admin_users() from public, anon;
grant execute on function public.tabrikuz_admin_users() to authenticated;

grant execute on function public.tabrikuz_admin_stats() to authenticated;

create policy "Public reads template images" on storage.objects for select to anon, authenticated
  using (bucket_id = 'site-templates');
create policy "Admins upload template images" on storage.objects for insert to authenticated
  with check (bucket_id = 'site-templates' and public.tabrikuz_is_admin());
create policy "Admins update template images" on storage.objects for update to authenticated
  using (bucket_id = 'site-templates' and public.tabrikuz_is_admin())
  with check (bucket_id = 'site-templates' and public.tabrikuz_is_admin());
create policy "Admins delete template images" on storage.objects for delete to authenticated
  using (bucket_id = 'site-templates' and public.tabrikuz_is_admin());
