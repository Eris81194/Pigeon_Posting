create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, auth as $$
  select coalesce((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin', false)
$$;

create or replace function public.list_admins()
returns table (user_id uuid, email text)
language plpgsql security definer set search_path = public, auth as $$
begin
  if not public.is_admin() then raise exception 'Only admins can list admins'; end if;
  return query
    select u.id, u.email::text from auth.users u
    where u.raw_app_meta_data ->> 'role' = 'admin' order by u.email;
end $$;

create or replace function public.set_admin_role(p_email text, p_is_admin boolean)
returns void
language plpgsql security definer set search_path = public, auth as $$
declare n int;
begin
  if not public.is_admin() then raise exception 'Only admins can assign roles'; end if;
  if not p_is_admin and lower(p_email) = lower(coalesce(auth.jwt() ->> 'email', '')) then
    raise exception 'You cannot remove your own admin role';
  end if;
  update auth.users
     set raw_app_meta_data = case when p_is_admin
           then coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
           else coalesce(raw_app_meta_data, '{}'::jsonb) - 'role' end
   where lower(email) = lower(p_email);
  get diagnostics n = row_count;
  if n = 0 then raise exception 'No user with email %', p_email; end if;
end $$;

revoke all on function public.list_admins() from public, anon;
revoke all on function public.set_admin_role(text, boolean) from public, anon;
grant execute on function public.list_admins() to authenticated;
grant execute on function public.set_admin_role(text, boolean) to authenticated;