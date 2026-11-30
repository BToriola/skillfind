-- ============================================================
-- SkillFind — record when a client taps "Contact on WhatsApp"
--
-- The conversation itself happens in WhatsApp, out of sight. What the
-- app can see is the tap: the moment a client chose to reach a
-- freelancer. It's intent, not proof of a sent message — but it's
-- the closest honest signal available, and the one the whole product
-- exists to produce.
--
-- Each tap can carry the search that led to it (search_id, also
-- written to search_requests), which gives the number that says
-- whether matching works: the share of searches that end in a contact.
--
-- What is NOT stored: who tapped. No user id, IP or session — counts
-- are all this needs, and Nigeria's Data Protection Act favours not
-- collecting what you don't use. Rows hold a freelancer, a time, a
-- source and an optional random search id.
--
-- Counts are approximate by design: anyone can tap, and the app keeps
-- one tap per browser per freelancer per day. Use them for insight,
-- never for ranking — a ranking input that anyone can write to is an
-- invitation to tap your own button up the grid.
-- ============================================================

begin;

-- Refuse to run anywhere that isn't the SkillFind database.
do $$
begin
  if to_regclass('public.freelancers') is null or to_regclass('public.search_requests') is null then
    raise exception 'Wrong database, or 007 not applied: needs public.freelancers and public.search_requests. Open the SQL editor for the project in NEXT_PUBLIC_SUPABASE_URL and run 007 first if needed.';
  end if;
  if to_regprocedure('public.is_admin()') is null or to_regprocedure('public.owns_freelancer(uuid)') is null then
    raise exception 'public.is_admin() / public.owns_freelancer() missing — run 001_harden_rls.sql in this project first.';
  end if;
end
$$;

create table if not exists public.contact_taps (
  id             bigint generated always as identity primary key,
  freelancer_id  uuid not null references public.freelancers(id) on delete cascade,
  channel        text not null default 'whatsapp' check (channel in ('whatsapp')),
  -- Where the button was: the full profile page or the directory pop-up.
  source         text not null check (source in ('profile', 'modal')),
  search_id      uuid,
  created_at     timestamptz not null default now()
);

create index if not exists contact_taps_freelancer_created_idx
  on public.contact_taps (freelancer_id, created_at desc);
create index if not exists contact_taps_created_idx
  on public.contact_taps (created_at desc);
create index if not exists contact_taps_search_idx
  on public.contact_taps (search_id) where search_id is not null;

-- The other half of the search → contact link.
alter table public.search_requests add column if not exists search_id uuid;
create index if not exists search_requests_search_idx
  on public.search_requests (search_id) where search_id is not null;

alter table public.contact_taps enable row level security;

-- Logged-out visitors may record a tap on any approved listing. This is a
-- separate policy from the signed-in one on purpose: owns_freelancer() is
-- not executable by anon (001), so a shared policy calling it would reject
-- every logged-out tap.
drop policy if exists "contact_taps_insert_anon" on public.contact_taps;
create policy "contact_taps_insert_anon"
on public.contact_taps for insert
to anon
with check (
  exists (select 1 from public.freelancers f
          where f.id = contact_taps.freelancer_id and f.is_approved)
);

-- Signed-in users likewise — except on their own listing, so a freelancer
-- can't inflate their own count while logged in.
drop policy if exists "contact_taps_insert_authenticated" on public.contact_taps;
create policy "contact_taps_insert_authenticated"
on public.contact_taps for insert
to authenticated
with check (
  exists (select 1 from public.freelancers f
          where f.id = contact_taps.freelancer_id and f.is_approved)
  and not public.owns_freelancer(contact_taps.freelancer_id)
);

-- Admins see everything; a freelancer sees the taps on their own listing
-- (which carry nothing about who tapped). No update or delete policy, so
-- RLS denies both through the API.
drop policy if exists "contact_taps_select_admin_or_owner" on public.contact_taps;
create policy "contact_taps_select_admin_or_owner"
on public.contact_taps for select
to authenticated
using (public.is_admin() or public.owns_freelancer(contact_taps.freelancer_id));

commit;
