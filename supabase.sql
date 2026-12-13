-- Τρέξε αυτό το αρχείο μία φορά στο Supabase: SQL Editor -> New query -> Run.
-- Μπορείς να το τρέξεις ξανά χωρίς πρόβλημα.
--
-- Πώς προστατεύονται τα δεδομένα:
--  * Οι πίνακες δεν ανοίγουν απευθείας σε κανέναν (ούτε σε συνδεδεμένους χρήστες).
--  * Η εφαρμογή διαβάζει και γράφει μόνο μέσω των συναρτήσεων app_*.
--  * Οι συναρτήσεις δουλεύουν μόνο για συνδεδεμένο χρήστη (email + κωδικός) που
--    υπάρχει στον πίνακα app_members. Ο έλεγχος γίνεται σε κάθε κλήση, άρα όταν
--    αφαιρέσεις κάποιον από τα μέλη χάνει την πρόσβαση αμέσως.

-- 1. Μέλη που επιτρέπεται να βλέπουν τα δεδομένα
create table if not exists public.app_members (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text,
  created_at timestamptz not null default now()
);
alter table public.app_members enable row level security;
revoke all on public.app_members from anon, authenticated;

-- Ρόλος: 'editor' (βλέπει και αλλάζει) ή 'viewer' (μόνο βλέπει).
-- Όσοι υπήρχαν ήδη γίνονται 'editor', άρα δεν αλλάζει τίποτα για αυτούς.
alter table public.app_members add column if not exists role text not null default 'editor';
do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'app_members_role_check') then
    alter table public.app_members
      add constraint app_members_role_check check (role in ('editor', 'viewer'));
  end if;
end
$$;

-- 2. Τα δεδομένα της εφαρμογής (μία κοινή εγγραφή για όλους τους χρήστες)
create table if not exists public.app_data (
  id text primary key default 'main',
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default clock_timestamp()
);
alter table public.app_data enable row level security;
revoke all on public.app_data from anon, authenticated;

-- 3. Μεταφορά από την παλιά έκδοση με κωδικό ομάδας (αν υπήρχε)
do $$
begin
  if to_regclass('public.app_state') is not null then
    insert into public.app_data (id, data, updated_at)
    select 'main', data, updated_at
    from public.app_state
    order by updated_at desc
    limit 1
    on conflict (id) do nothing;
  end if;
end
$$;

-- 4. Κλείσιμο της παλιάς πρόσβασης με κωδικό ομάδας
drop function if exists public.get_state(text);
drop function if exists public.get_version(text);
drop function if exists public.put_state(text, jsonb, timestamptz);
do $$
begin
  if to_regclass('public.app_state') is not null then
    execute 'revoke all on public.app_state from anon, authenticated';
  end if;
end
$$;

-- 5. Έλεγχος μέλους
create or replace function public.app_is_member()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.app_members where user_id = auth.uid());
$$;

-- 6. Ανάγνωση, έκδοση και εγγραφή δεδομένων
create or replace function public.app_get_state()
returns json
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.app_is_member() then
    raise exception 'not a member' using errcode = '42501';
  end if;
  return (
    select json_build_object(
      'data', data,
      'updated_at', updated_at,
      'role', (select role from public.app_members where user_id = auth.uid())
    )
    from public.app_data
    where id = 'main'
  );
end;
$$;

create or replace function public.app_my_role()
returns text
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  r text;
begin
  select role into r from public.app_members where user_id = auth.uid();
  if r is null then
    raise exception 'not a member' using errcode = '42501';
  end if;
  return r;
end;
$$;

create or replace function public.app_get_version()
returns timestamptz
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.app_is_member() then
    raise exception 'not a member' using errcode = '42501';
  end if;
  return (select updated_at from public.app_data where id = 'main');
end;
$$;

create or replace function public.app_put_state(p_data jsonb, p_expected timestamptz)
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  current_ts timestamptz;
  new_ts timestamptz := clock_timestamp();
  inserted_ts timestamptz;
begin
  if not public.app_is_member() then
    raise exception 'not a member' using errcode = '42501';
  end if;

  -- Όσοι έχουν ρόλο 'viewer' δεν μπορούν να γράψουν, ό,τι κι αν στείλει η εφαρμογή τους.
  if not exists (select 1 from public.app_members where user_id = auth.uid() and role = 'editor') then
    raise exception 'read only';
  end if;

  select updated_at into current_ts from public.app_data where id = 'main' for update;

  if not found then
    if p_expected is not null then
      return null;
    end if;
    insert into public.app_data (id, data, updated_at)
    values ('main', p_data, new_ts)
    on conflict (id) do nothing
    returning updated_at into inserted_ts;
    return inserted_ts;
  end if;

  if p_expected is distinct from current_ts then
    return null;
  end if;

  update public.app_data set data = p_data, updated_at = new_ts where id = 'main';
  return new_ts;
end;
$$;

-- 7. Δικαιώματα: μόνο συνδεδεμένοι χρήστες, όχι ανώνυμοι
revoke all on function public.app_is_member() from public, anon;
revoke all on function public.app_my_role() from public, anon;
revoke all on function public.app_get_state() from public, anon;
revoke all on function public.app_get_version() from public, anon;
revoke all on function public.app_put_state(jsonb, timestamptz) from public, anon;
grant execute on function public.app_is_member() to authenticated;
grant execute on function public.app_my_role() to authenticated;
grant execute on function public.app_get_state() to authenticated;
grant execute on function public.app_get_version() to authenticated;
grant execute on function public.app_put_state(jsonb, timestamptz) to authenticated;

-- ΠΡΟΣΘΗΚΗ ΜΕΛΟΥΣ (κάνε το αφού φτιάξεις τον χρήστη στο Authentication -> Users).
-- Ρόλος 'editor' = βλέπει και αλλάζει, 'viewer' = μόνο βλέπει:
--
--   insert into public.app_members (user_id, email, role)
--   select id, email, 'editor' from auth.users where email = 'nikos@example.com'
--   on conflict (user_id) do update set role = excluded.role;
--
-- ΑΛΛΑΓΗ ΡΟΛΟΥ (ισχύει στον επόμενο συγχρονισμό):
--
--   update public.app_members set role = 'viewer' where email = 'nikos@example.com';
--
-- ΑΠΟΚΛΕΙΣΜΟΣ ΜΕΛΟΥΣ (χάνει την πρόσβαση αμέσως):
--
--   delete from public.app_members where email = 'nikos@example.com';
--
-- ΛΙΣΤΑ ΜΕΛΩΝ:
--
--   select email, role, created_at from public.app_members order by created_at;
