-- Year-in-review ("Wrapped") numbers files, one row per year (#528).
--
-- life's `jobs/wrapped_export.py` writes `wrapped-<year>.json` (life ADR 0088)
-- and `scripts/import-wrapped.mjs` loads it here verbatim. courtfolio does not
-- recompute any of it: `doc` is the file, parsed and validated on read by
-- `lib/schemas/wrapped.ts`.
--
-- PRIVATE: OWNER-ONLY READS. The file holds body weight, spend, trips and
-- places, and this site is public. Unlike the events tables (service-role
-- only), the Wrapped page has to read this as the signed-in owner, so it gets
-- the same owner-uid policy as `cardio_body_mass_trend`
-- (20260726150000_scope_private_health_trends_to_owner.sql): anon reads
-- nothing, any other signed-in user reads nothing, and only the importer's
-- service-role key writes. Nothing here is public until a later issue (#533)
-- settles an explicit allowlist.
--
-- Not in scripts/sync-staging.mjs's table list: staging gets the schema from
-- this migration but no rows, which is right for private data.
--
-- All DDL is idempotent so re-applying is a safe no-op.

create table if not exists public.wrapped_years (
  -- The calendar year the file covers (America/Los_Angeles, per the exporter).
  year integer primary key check (year between 2000 and 2100),
  -- The exporter's `schema_version`. The importer refuses versions it does
  -- not know, so a row here is always one the reader can parse.
  schema_version integer not null check (schema_version > 0),
  -- The exporter's `as_of`: the one instant every number in `doc` was read
  -- at. The importer will not replace a row with an older `as_of` unless forced.
  as_of timestamptz not null,
  -- The whole numbers file, verbatim.
  doc jsonb not null,
  imported_at timestamptz not null default now()
);

comment on table public.wrapped_years is
  'One Wrapped numbers file (life wrapped_export.py, ADR 0088 there) per year, stored verbatim (#528). Owner-only reads; written by scripts/import-wrapped.mjs with the service role.';

alter table public.wrapped_years enable row level security;

-- Supabase grants anon and authenticated table privileges by default. Take
-- them all back, then give authenticated SELECT only, so the policy below is
-- the single thing that decides who reads a row, and no client role can write.
revoke all on public.wrapped_years from anon, authenticated;
grant select on public.wrapped_years to authenticated;

drop policy if exists "owner can read wrapped years" on public.wrapped_years;

create policy "owner can read wrapped years"
  on public.wrapped_years
  for select
  to authenticated
  using (auth.uid() = 'b82e447c-0814-408c-92be-c6dd4abdf6e4'::uuid);
