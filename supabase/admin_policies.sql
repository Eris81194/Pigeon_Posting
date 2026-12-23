-- Admin full-access policies. Run once in the Supabase SQL editor. Safe to re-run.
-- Requires the existing public.is_admin() (defined in admin_roles.sql, reads
-- app_metadata.role = 'admin' from the JWT). This script does NOT redefine it.
-- Policies are PERMISSIVE, so they are OR'ed with your existing policies:
-- admins get full access, everyone else keeps whatever they have today.

-- 1. One "admin full access" policy (select/insert/update/delete) on every table in public.
do $$
declare t record;
begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('drop policy if exists "admin full access" on public.%I', t.tablename);
    execute format(
      'create policy "admin full access" on public.%I for all to authenticated using (public.is_admin()) with check (public.is_admin())',
      t.tablename);
  end loop;
end $$;

-- 2. Storage: admins can do anything with files in every bucket.
drop policy if exists "admin full access" on storage.objects;
create policy "admin full access" on storage.objects
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());
