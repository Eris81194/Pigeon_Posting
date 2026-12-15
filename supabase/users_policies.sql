-- Run in the Supabase SQL editor. Policies only; the table schema is not changed.
-- Lets a signed-in user read and create their own row in "Users" (matched by email).
-- Without a SELECT policy, the front end cannot find the profile it just saved, so
-- Interests sends the user back to Profile in a loop.
-- Skip any policy you already have; policies are OR-ed, so duplicates are harmless.

alter table public."Users" enable row level security;

drop policy if exists "users read own"   on public."Users";
drop policy if exists "users insert own" on public."Users";

create policy "users read own" on public."Users" for select to authenticated
  using (lower(email) = lower(auth.jwt() ->> 'email'));

create policy "users insert own" on public."Users" for insert to authenticated
  with check (lower(email) = lower(auth.jwt() ->> 'email'));
