-- Ειδοποιήσεις στο κινητό μισή ώρα πριν από κάθε ραντεβού, ακόμα κι όταν η εφαρμογή είναι κλειστή.
-- Τρέξε το μετά το supabase.sql. Μπορεί να τρέξει ξανά χωρίς πρόβλημα.

-- Οι συσκευές που δέχονται ειδοποιήσεις
create table if not exists public.app_push_subs (
  endpoint text primary key,
  user_id uuid references auth.users (id) on delete cascade,
  sub jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.app_push_subs enable row level security;
revoke all on public.app_push_subs from anon, authenticated;

-- Ποια ραντεβού έχουν ήδη ειδοποιηθεί, ώστε να μη σταλούν δύο φορές
create table if not exists public.app_push_sent (
  key text primary key,
  sent_at timestamptz not null default now()
);
alter table public.app_push_sent enable row level security;
revoke all on public.app_push_sent from anon, authenticated;

create or replace function public.app_push_subscribe(p_sub jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.app_is_member() then
    raise exception 'not a member' using errcode = '42501';
  end if;
  if coalesce(p_sub->>'endpoint', '') !~ '^https://' or p_sub->'keys'->>'p256dh' is null or p_sub->'keys'->>'auth' is null then
    raise exception 'bad subscription';
  end if;
  insert into public.app_push_subs (endpoint, user_id, sub, updated_at)
  values (p_sub->>'endpoint', auth.uid(), p_sub, now())
  on conflict (endpoint) do update set user_id = excluded.user_id, sub = excluded.sub, updated_at = now();
end;
$$;

create or replace function public.app_push_unsubscribe(p_endpoint text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.app_is_member() then
    raise exception 'not a member' using errcode = '42501';
  end if;
  delete from public.app_push_subs where endpoint = p_endpoint;
end;
$$;

revoke all on function public.app_push_subscribe(jsonb) from public, anon;
revoke all on function public.app_push_unsubscribe(text) from public, anon;
grant execute on function public.app_push_subscribe(jsonb) to authenticated;
grant execute on function public.app_push_unsubscribe(text) to authenticated;

-- Όταν αφαιρείς μέλος, σταματούν και οι ειδοποιήσεις του
create or replace function public.app_push_drop_member()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.app_push_subs where user_id = old.user_id;
  return old;
end;
$$;
drop trigger if exists app_push_drop_member on public.app_members;
create trigger app_push_drop_member after delete on public.app_members
for each row execute function public.app_push_drop_member();

-- Χρονοδιακόπτης: κάθε λεπτό καλεί τη συνάρτηση appt-reminders.
-- Το ΜΥΣΤΙΚΟ είναι το ίδιο με το CRON_SECRET της συνάρτησης.
--
--   create extension if not exists pg_cron;
--   create extension if not exists pg_net;
--   select cron.schedule('appt-reminders', '* * * * *', $job$
--     select net.http_post(
--       url := 'https://metawnvgfwykjculyizd.supabase.co/functions/v1/appt-reminders',
--       headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', 'ΜΥΣΤΙΚΟ'),
--       body := '{}'::jsonb
--     );
--   $job$);
