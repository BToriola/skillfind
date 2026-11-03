-- ============================================================
-- SkillFind — log what clients search for
--
-- With a small directory, many requests have no good answer yet. Each
-- one is a precise recruiting brief ("tailor in Ibadan", "generator
-- repair in Lekki") that was previously thrown away. This keeps them,
-- along with how well the directory answered, so the gaps can be read
-- straight off a query and the right freelancers invited.
--
-- Anonymous by design: no user_id, no IP, no session. A request like
-- "lawyer for my divorce in Abuja" is sensitive enough without tying it
-- to an account, and nothing here needs to know who searched — only
-- what was asked and whether anyone fit. That also keeps this table
-- clear of personal data under Nigeria's Data Protection Act, as far
-- as the app's own fields go. (A visitor can still type personal
-- details into the query itself; the 300-character cap limits that,
-- and admins should treat the column as potentially sensitive.)
-- ============================================================

begin;

create table if not exists public.search_requests (
  id            bigint generated always as identity primary key,
  query         text not null check (char_length(query) between 1 and 300),
  keywords      text[] not null default '{}' check (cardinality(keywords) <= 10),
  category      text,
  state         text,
  result_count  integer not null check (result_count >= 0),
  -- Listings that actually matched a keyword, not just the filters.
  -- strong_count = 0 is the "nobody fits" signal this table exists for.
  strong_count  integer not null check (strong_count >= 0 and strong_count <= result_count),
  -- 'ai' when smart-search read the request; 'fallback' when it was busy
  -- or unreachable and the raw words were matched instead.
  source        text not null default 'ai' check (source in ('ai', 'fallback')),
  created_at    timestamptz not null default now()
);

create index if not exists search_requests_created_at_idx
  on public.search_requests (created_at desc);

alter table public.search_requests enable row level security;

-- Anyone may add a row (searching doesn't need an account); nobody but
-- an admin may read them back, and nobody may edit or delete through
-- the API. With no update/delete policy, RLS denies both by default.
drop policy if exists "search_requests_insert_any" on public.search_requests;
create policy "search_requests_insert_any"
on public.search_requests for insert
to anon, authenticated
with check (true);

drop policy if exists "search_requests_select_admin" on public.search_requests;
create policy "search_requests_select_admin"
on public.search_requests for select
to authenticated
using (public.is_admin());

commit;
