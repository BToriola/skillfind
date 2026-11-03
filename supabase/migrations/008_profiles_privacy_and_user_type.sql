-- ============================================================
-- SkillFind — lock profiles down, and remember freelancer vs client
--
-- 1. PRIVACY (urgent)
--    Anyone holding the public anon key — which ships to every
--    visitor's browser — could read every row of profiles: names,
--    emails, business names and roles of all users. 001 created the
--    right policy (owner or admin only, signed-in users only), but
--    Postgres combines policies with OR, so an older permissive
--    policy that 001 didn't know the name of (Supabase's starter
--    "viewable by everyone" policy is the usual suspect) still lets
--    everyone in. Dropping by name can't catch an unknown name, so
--    this drops EVERY policy on profiles and recreates exactly the
--    four 001 intended.
--
-- 2. user_type
--    The Google sign-in callback reads profiles.user_type and the
--    "How will you use SkillFind?" screen writes it — but the column
--    never existed. The read failed, the callback took the failure
--    for "new user", and asked the question on every sign-in; the
--    answer failed to save for the same reason, so it never stuck.
-- ============================================================

begin;

-- ── 0. Right database? ──────────────────────────────────────
-- This replaces every policy on profiles, so it must never run against
-- some other project. The first attempt did exactly that (the SQL editor
-- was pointed at a project with no freelancers table) and only failed by
-- luck, at the last statement. Stop first, with a clear message.
do $$
begin
  if to_regclass('public.freelancers') is null or to_regclass('public.profiles') is null then
    raise exception 'Wrong database: no public.freelancers table here. Open the SQL editor for the project in NEXT_PUBLIC_SUPABASE_URL (https://<project-id>.supabase.co) and run this there.';
  end if;
  if to_regprocedure('public.is_admin()') is null then
    raise exception 'public.is_admin() is missing — run 001_harden_rls.sql in this project first.';
  end if;
end
$$;

-- ── 1. Privacy ──────────────────────────────────────────────

do $$
declare
  p record;
begin
  for p in
    select policyname from pg_policies
    where schemaname = 'public' and tablename = 'profiles'
  loop
    execute format('drop policy %I on public.profiles', p.policyname);
  end loop;
end
$$;

alter table public.profiles enable row level security;

create policy "profiles_select_own_or_admin"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_admin());

create policy "profiles_insert_self"
on public.profiles for insert
to authenticated
with check (id = auth.uid());

create policy "profiles_update_own_or_admin"
on public.profiles for update
to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

create policy "profiles_delete_admin"
on public.profiles for delete
to authenticated
using (public.is_admin());


-- ── 2. user_type ────────────────────────────────────────────

alter table public.profiles
  add column if not exists user_type text;

alter table public.profiles drop constraint if exists profiles_user_type_valid;
alter table public.profiles add constraint profiles_user_type_valid
  check (user_type is null or user_type in ('freelancer', 'client'));

-- Anyone who already has a listing is a freelancer — no need to ask.
-- Everyone else stays null and is asked once more, then remembered.
update public.profiles p
   set user_type = 'freelancer'
 where p.user_type is null
   and exists (select 1 from public.freelancers f where f.user_id = p.id);

commit;

-- ── Check after running ─────────────────────────────────────
-- Should list exactly the four policies above:
--   select policyname, cmd, roles from pg_policies
--   where schemaname = 'public' and tablename = 'profiles';
