-- 0001_foundation.sql
-- Roles, jurisdictions, profiles, and the triggers/policies that protect them.

-- ---------------------------------------------------------------------------
-- 1. Types
-- ---------------------------------------------------------------------------

create type public.user_role as enum ('client', 'lawyer', 'firm_admin', 'platform_admin');
create type public.coverage_level as enum ('full', 'partial', 'coming_soon');

-- ---------------------------------------------------------------------------
-- 2. Jurisdictions (countries -> states/regions)
-- ---------------------------------------------------------------------------

create table public.jurisdictions (
  id          uuid primary key default gen_random_uuid(),
  parent_id   uuid references public.jurisdictions (id) on delete restrict,
  code        text not null unique,
  name        text not null,
  level       text not null check (level in ('country', 'region')),
  has_regions boolean not null default false,
  coverage    public.coverage_level not null default 'coming_soon',
  is_active   boolean not null default true,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  -- Countries have no parent; regions always have one.
  constraint jurisdictions_level_parent_check check (
    (level = 'country' and parent_id is null)
    or (level = 'region' and parent_id is not null)
  )
);

comment on table public.jurisdictions is
  'Countries (parent_id null) and their states/regions. Managed by admins via SQL only.';

create index jurisdictions_parent_id_idx on public.jurisdictions (parent_id);

alter table public.jurisdictions enable row level security;

-- Anyone, including anonymous visitors, can read active jurisdictions.
create policy "Active jurisdictions are readable by everyone"
  on public.jurisdictions
  for select
  to anon, authenticated
  using (is_active);

-- No insert/update/delete policies: changes are admin-only via SQL.
revoke insert, update, delete, truncate on public.jurisdictions from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Profiles (one row per auth user)
-- ---------------------------------------------------------------------------

create table public.profiles (
  id                      uuid primary key references auth.users (id) on delete cascade,
  role                    public.user_role not null default 'client',
  full_name               text check (full_name is null or char_length(full_name) <= 200),
  default_jurisdiction_id uuid references public.jurisdictions (id) on delete set null,
  onboarding_completed    boolean not null default false,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now(),
  -- Onboarding cannot be marked complete without a jurisdiction.
  constraint profiles_onboarding_requires_jurisdiction check (
    not onboarding_completed or default_jurisdiction_id is not null
  )
);

comment on table public.profiles is
  'Public profile for each auth user. Created by the handle_new_user trigger.';

create index profiles_default_jurisdiction_id_idx on public.profiles (default_jurisdiction_id);

alter table public.profiles enable row level security;

-- A user can read only their own profile.
create policy "Users can view their own profile"
  on public.profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- A user can update only their own profile (role changes are blocked by trigger).
create policy "Users can update their own profile"
  on public.profiles
  for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- No insert policy (rows are created by the trigger) and no delete policy.
revoke insert, delete, truncate on public.profiles from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 4. Triggers
-- ---------------------------------------------------------------------------

-- 4.1 Create a profile when a new auth user signs up.
-- Only 'client' or 'lawyer' can be requested; anything else falls back to 'client'.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  requested_role text := new.raw_user_meta_data ->> 'role';
  requested_name text := nullif(btrim(new.raw_user_meta_data ->> 'full_name'), '');
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    left(requested_name, 200),
    case
      when requested_role in ('client', 'lawyer') then requested_role::public.user_role
      else 'client'::public.user_role
    end
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 4.2 Keep updated_at current.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- 4.3 Block role changes unless made with the service role or directly in SQL
-- (e.g. an admin in the Supabase SQL editor). Users can never promote themselves.
create or replace function public.prevent_role_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.role is distinct from old.role then
    if coalesce(auth.role(), '') <> 'service_role'
       and current_user not in ('postgres', 'supabase_admin', 'service_role') then
      raise exception 'You are not allowed to change the role of a profile.'
        using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_prevent_role_change
  before update on public.profiles
  for each row execute function public.prevent_role_change();

-- Trigger functions are not meant to be called directly through the API.
revoke execute on function public.handle_new_user() from public, anon, authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;
revoke execute on function public.prevent_role_change() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Seed jurisdictions (idempotent; mirrored in supabase/seed.sql)
-- ---------------------------------------------------------------------------

insert into public.jurisdictions (code, name, level, has_regions, coverage, sort_order)
values
  ('NG', 'Nigeria',        'country', true,  'partial',     1),
  ('GB', 'United Kingdom', 'country', true,  'coming_soon', 2),
  ('DE', 'Germany',        'country', false, 'coming_soon', 3)
on conflict (code) do nothing;

insert into public.jurisdictions (parent_id, code, name, level, coverage, sort_order)
select parent.id, v.code, v.name, 'region', v.coverage::public.coverage_level, v.sort_order
from (
  values
    ('NG', 'NG-LA',  'Lagos State',               'partial',     1),
    ('NG', 'NG-FC',  'Federal Capital Territory', 'coming_soon', 2),
    ('NG', 'NG-OG',  'Ogun State',                'coming_soon', 3),
    ('NG', 'NG-OY',  'Oyo State',                 'coming_soon', 4),
    ('NG', 'NG-RI',  'Rivers State',              'coming_soon', 5),
    ('GB', 'GB-EAW', 'England & Wales',           'coming_soon', 1),
    ('GB', 'GB-SCT', 'Scotland',                  'coming_soon', 2),
    ('GB', 'GB-NIR', 'Northern Ireland',          'coming_soon', 3)
) as v (parent_code, code, name, coverage, sort_order)
join public.jurisdictions parent on parent.code = v.parent_code
on conflict (code) do nothing;
