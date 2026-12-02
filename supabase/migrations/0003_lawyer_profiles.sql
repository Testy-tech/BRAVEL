-- 0003_lawyer_profiles.sql
-- Practice areas, lawyer profiles, verification documents, the admin audit log and the
-- storage buckets they use. Lawyers can submit for review; only platform admins verify.

-- ---------------------------------------------------------------------------
-- 1. Types
-- ---------------------------------------------------------------------------

create type public.verification_status as enum ('draft', 'pending', 'verified', 'rejected', 'suspended');
create type public.verification_doc_kind as enum ('call_certificate', 'practising_fee_receipt', 'id_document');

-- ---------------------------------------------------------------------------
-- 2. Practice areas (reference list, like jurisdictions)
-- ---------------------------------------------------------------------------

create table public.practice_areas (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name        text not null,
  sort_order  int not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

comment on table public.practice_areas is 'Areas of law lawyers practise in. Managed via SQL only.';

alter table public.practice_areas enable row level security;

create policy "Active practice areas are readable by everyone"
  on public.practice_areas for select
  to anon, authenticated
  using (is_active);

revoke insert, update, delete, truncate on public.practice_areas from anon, authenticated;

insert into public.practice_areas (slug, name, sort_order) values
  ('tenancy',            'Tenancy and recovery of premises', 1),
  ('land-property',      'Land and property',                2),
  ('family',             'Family and divorce',               3),
  ('employment',         'Employment',                       4),
  ('corporate',          'Corporate and commercial',         5),
  ('criminal',           'Criminal defence',                 6),
  ('debt-recovery',      'Debt recovery',                    7),
  ('wills-probate',      'Wills and probate',                8),
  ('immigration',        'Immigration',                      9),
  ('intellectual-property', 'Intellectual property',        10)
on conflict (slug) do nothing;

-- ---------------------------------------------------------------------------
-- 3. Lawyer profiles
-- ---------------------------------------------------------------------------

create table public.lawyer_profiles (
  id                       uuid primary key references public.profiles (id) on delete cascade,
  -- Public (shown to clients once verified)
  headline                 text check (headline is null or char_length(headline) <= 140),
  bio                      text check (bio is null or char_length(bio) <= 2000),
  photo_path               text check (photo_path is null or char_length(photo_path) <= 300),
  year_of_call             int check (year_of_call is null or year_of_call between 1950 and 2100),
  languages                text[] not null default array['English']::text[]
                             check (cardinality(languages) <= 10),
  firm_name                text check (firm_name is null or char_length(firm_name) <= 200),
  office_city              text check (office_city is null or char_length(office_city) <= 120),
  consultation_note        text check (consultation_note is null or char_length(consultation_note) <= 300),
  accepting_clients        boolean not null default true,
  -- Private (owner, admins, and connected clients only)
  phone                    text check (phone is null or char_length(phone) <= 40),
  contact_email            text check (contact_email is null or char_length(contact_email) <= 254),
  enrolment_number         text unique check (enrolment_number is null or char_length(enrolment_number) <= 40),
  nba_branch               text check (nba_branch is null or char_length(nba_branch) <= 120),
  -- Verification
  verification_status      public.verification_status not null default 'draft',
  submitted_at             timestamptz,
  verified_at              timestamptz,
  verified_by              uuid references public.profiles (id) on delete set null,
  verification_expires_at  timestamptz,
  rejection_reason         text check (rejection_reason is null or char_length(rejection_reason) <= 1000),
  created_at               timestamptz not null default now(),
  updated_at               timestamptz not null default now()
);

comment on table public.lawyer_profiles is
  'One row per lawyer. Clients never read this table directly: they use public_lawyer_profile() and match_lawyers().';

create index lawyer_profiles_status_idx on public.lawyer_profiles (verification_status);

create table public.lawyer_jurisdictions (
  lawyer_id       uuid not null references public.lawyer_profiles (id) on delete cascade,
  jurisdiction_id uuid not null references public.jurisdictions (id) on delete restrict,
  primary key (lawyer_id, jurisdiction_id)
);
create index lawyer_jurisdictions_jurisdiction_idx on public.lawyer_jurisdictions (jurisdiction_id);

create table public.lawyer_practice_areas (
  lawyer_id         uuid not null references public.lawyer_profiles (id) on delete cascade,
  practice_area_id  uuid not null references public.practice_areas (id) on delete restrict,
  primary key (lawyer_id, practice_area_id)
);
create index lawyer_practice_areas_area_idx on public.lawyer_practice_areas (practice_area_id);

create table public.verification_documents (
  id            uuid primary key default gen_random_uuid(),
  lawyer_id     uuid not null references public.lawyer_profiles (id) on delete cascade,
  kind          public.verification_doc_kind not null,
  storage_path  text not null check (char_length(storage_path) <= 400),
  file_name     text not null check (char_length(file_name) <= 200),
  uploaded_at   timestamptz not null default now(),
  unique (lawyer_id, kind)
);

-- ---------------------------------------------------------------------------
-- 4. Admin audit log (append-only)
-- ---------------------------------------------------------------------------

create table public.admin_actions (
  id            uuid primary key default gen_random_uuid(),
  admin_id      uuid references public.profiles (id) on delete set null,
  action        text not null check (char_length(action) <= 60),
  target_table  text not null check (char_length(target_table) <= 60),
  target_id     uuid,
  reason        text check (reason is null or char_length(reason) <= 1000),
  created_at    timestamptz not null default now()
);
create index admin_actions_created_idx on public.admin_actions (created_at desc);

-- ---------------------------------------------------------------------------
-- 5. Helpers
-- ---------------------------------------------------------------------------

-- True for the service role and for SQL run as the database owner (incl. security definer functions).
create or replace function public.is_privileged_context()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(auth.role(), '') = 'service_role'
      or current_user in ('postgres', 'supabase_admin', 'service_role');
$$;

create or replace function public.is_lawyer_role(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = uid and p.role in ('lawyer', 'firm_admin')
  );
$$;

-- What is still missing before a lawyer can submit for review (empty array = ready).
create or replace function public.lawyer_submission_gaps(p_lawyer_id uuid)
returns text[]
language sql
stable
security definer
set search_path = ''
as $$
  select array_remove(array[
    case when coalesce(nullif(btrim(lp.headline), ''), '') = '' then 'headline' end,
    case when coalesce(nullif(btrim(lp.enrolment_number), ''), '') = '' then 'enrolment_number' end,
    case when lp.year_of_call is null then 'year_of_call' end,
    case when coalesce(nullif(btrim(p.full_name), ''), '') = '' then 'full_name' end,
    case when not exists (select 1 from public.lawyer_jurisdictions j where j.lawyer_id = lp.id) then 'jurisdictions' end,
    case when not exists (select 1 from public.lawyer_practice_areas a where a.lawyer_id = lp.id) then 'practice_areas' end,
    case when not exists (select 1 from public.verification_documents d where d.lawyer_id = lp.id and d.kind = 'call_certificate') then 'call_certificate' end,
    case when not exists (select 1 from public.verification_documents d where d.lawyer_id = lp.id and d.kind = 'practising_fee_receipt') then 'practising_fee_receipt' end
  ], null)
  from public.lawyer_profiles lp
  join public.profiles p on p.id = lp.id
  where lp.id = p_lawyer_id
    and (p_lawyer_id = (select auth.uid()) or public.is_platform_admin() or public.is_privileged_context());
$$;

-- ---------------------------------------------------------------------------
-- 6. Triggers
-- ---------------------------------------------------------------------------

create trigger lawyer_profiles_set_updated_at
  before update on public.lawyer_profiles
  for each row execute function public.set_updated_at();

-- Lawyers may only move draft/rejected -> pending (submit) or pending -> draft (withdraw).
-- Verification fields are admin-only. Changing the enrolment number of a verified profile
-- sends it back to review.
create or replace function public.guard_lawyer_verification()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  gaps text[];
begin
  if public.is_privileged_context() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.verification_status := 'draft';
    new.submitted_at := null;
    new.verified_at := null;
    new.verified_by := null;
    new.verification_expires_at := null;
    new.rejection_reason := null;
    return new;
  end if;

  -- Users can never edit the admin-owned fields directly.
  new.verified_at := old.verified_at;
  new.verified_by := old.verified_by;
  new.verification_expires_at := old.verification_expires_at;
  new.rejection_reason := old.rejection_reason;
  new.submitted_at := old.submitted_at;

  -- Key identity change on a verified profile -> back to review.
  if old.verification_status = 'verified'
     and new.enrolment_number is distinct from old.enrolment_number then
    new.verification_status := 'pending';
    new.submitted_at := now();
    new.verified_at := null;
    new.verified_by := null;
    new.verification_expires_at := null;
    return new;
  end if;

  if new.verification_status is distinct from old.verification_status then
    if new.verification_status = 'pending' and old.verification_status in ('draft', 'rejected') then
      gaps := public.lawyer_submission_gaps(new.id);
      if cardinality(coalesce(gaps, '{}')) > 0 then
        raise exception 'Your profile is not complete yet: %', array_to_string(gaps, ', ')
          using errcode = '23514';
      end if;
      new.submitted_at := now();
      new.rejection_reason := null;
    elsif new.verification_status = 'draft' and old.verification_status = 'pending' then
      new.submitted_at := null;
    else
      raise exception 'You are not allowed to change the verification status.'
        using errcode = '42501';
    end if;
  end if;

  return new;
end;
$$;

create trigger lawyer_profiles_guard_verification
  before insert or update on public.lawyer_profiles
  for each row execute function public.guard_lawyer_verification();

-- A verified lawyer who changes their name goes back to review.
create or replace function public.lawyer_name_change_resets_verification()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.full_name is distinct from old.full_name then
    update public.lawyer_profiles
       set verification_status = 'pending',
           submitted_at = now(),
           verified_at = null,
           verified_by = null,
           verification_expires_at = null
     where id = new.id
       and verification_status = 'verified';
  end if;
  return new;
end;
$$;

create trigger profiles_lawyer_name_change
  after update of full_name on public.profiles
  for each row execute function public.lawyer_name_change_resets_verification();

-- ---------------------------------------------------------------------------
-- 7. Admin verification function
-- ---------------------------------------------------------------------------

create or replace function public.admin_set_verification(
  p_lawyer_id uuid,
  p_status public.verification_status,
  p_reason text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_status public.verification_status;
begin
  if not public.is_platform_admin() then
    raise exception 'Only platform admins can change verification.' using errcode = '42501';
  end if;
  if p_status not in ('verified', 'rejected', 'suspended') then
    raise exception 'Unsupported status: %', p_status using errcode = '22023';
  end if;
  if p_status in ('rejected', 'suspended') and coalesce(btrim(p_reason), '') = '' then
    raise exception 'A reason is required.' using errcode = '22023';
  end if;

  select verification_status into current_status
  from public.lawyer_profiles where id = p_lawyer_id for update;
  if not found then
    raise exception 'Lawyer not found.' using errcode = 'P0002';
  end if;

  update public.lawyer_profiles
     set verification_status = p_status,
         verified_at = case when p_status = 'verified' then now() else verified_at end,
         verified_by = case when p_status = 'verified' then (select auth.uid()) else verified_by end,
         verification_expires_at = case when p_status = 'verified' then now() + interval '12 months' else verification_expires_at end,
         rejection_reason = case when p_status = 'verified' then null else left(btrim(p_reason), 1000) end
   where id = p_lawyer_id;

  insert into public.admin_actions (admin_id, action, target_table, target_id, reason)
  values ((select auth.uid()), 'verification.' || p_status::text, 'lawyer_profiles', p_lawyer_id, nullif(btrim(p_reason), ''));
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Public read model: verified, unexpired profiles, public columns only
-- ---------------------------------------------------------------------------

create or replace function public.public_lawyer_profile(p_id uuid)
returns table (
  id uuid,
  full_name text,
  headline text,
  bio text,
  photo_path text,
  year_of_call int,
  languages text[],
  firm_name text,
  office_city text,
  consultation_note text,
  accepting_clients boolean,
  verified_at timestamptz,
  jurisdiction_ids uuid[],
  practice_area_ids uuid[]
)
language sql
stable
security definer
set search_path = ''
as $$
  select lp.id, p.full_name, lp.headline, lp.bio, lp.photo_path, lp.year_of_call, lp.languages,
         lp.firm_name, lp.office_city, lp.consultation_note, lp.accepting_clients, lp.verified_at,
         coalesce((select array_agg(j.jurisdiction_id) from public.lawyer_jurisdictions j where j.lawyer_id = lp.id), '{}'),
         coalesce((select array_agg(a.practice_area_id) from public.lawyer_practice_areas a where a.lawyer_id = lp.id), '{}')
  from public.lawyer_profiles lp
  join public.profiles p on p.id = lp.id
  where lp.id = p_id
    and lp.verification_status = 'verified'
    and (lp.verification_expires_at is null or lp.verification_expires_at > now())
    and (select auth.uid()) is not null;
$$;

-- ---------------------------------------------------------------------------
-- 9. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.lawyer_profiles enable row level security;
alter table public.lawyer_jurisdictions enable row level security;
alter table public.lawyer_practice_areas enable row level security;
alter table public.verification_documents enable row level security;
alter table public.admin_actions enable row level security;

-- lawyer_profiles: owner (lawyers only) and platform admins.
create policy "Lawyers can read their own profile"
  on public.lawyer_profiles for select to authenticated
  using (id = (select auth.uid()) or (select public.is_platform_admin()));

create policy "Lawyers can create their own profile"
  on public.lawyer_profiles for insert to authenticated
  with check (id = (select auth.uid()) and public.is_lawyer_role((select auth.uid())));

create policy "Lawyers can update their own profile"
  on public.lawyer_profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and public.is_lawyer_role((select auth.uid())));

-- Link tables: owner manages, admins read.
create policy "Read own jurisdictions"
  on public.lawyer_jurisdictions for select to authenticated
  using (lawyer_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "Add own jurisdictions"
  on public.lawyer_jurisdictions for insert to authenticated
  with check (lawyer_id = (select auth.uid()));
create policy "Remove own jurisdictions"
  on public.lawyer_jurisdictions for delete to authenticated
  using (lawyer_id = (select auth.uid()));

create policy "Read own practice areas"
  on public.lawyer_practice_areas for select to authenticated
  using (lawyer_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "Add own practice areas"
  on public.lawyer_practice_areas for insert to authenticated
  with check (lawyer_id = (select auth.uid()));
create policy "Remove own practice areas"
  on public.lawyer_practice_areas for delete to authenticated
  using (lawyer_id = (select auth.uid()));

create policy "Read own verification documents"
  on public.verification_documents for select to authenticated
  using (lawyer_id = (select auth.uid()) or (select public.is_platform_admin()));
create policy "Add own verification documents"
  on public.verification_documents for insert to authenticated
  with check (lawyer_id = (select auth.uid()));
create policy "Replace own verification documents"
  on public.verification_documents for update to authenticated
  using (lawyer_id = (select auth.uid()))
  with check (lawyer_id = (select auth.uid()));
create policy "Remove own verification documents"
  on public.verification_documents for delete to authenticated
  using (lawyer_id = (select auth.uid()));

create policy "Platform admins can read admin actions"
  on public.admin_actions for select to authenticated
  using ((select public.is_platform_admin()));

revoke all on public.lawyer_profiles, public.lawyer_jurisdictions, public.lawyer_practice_areas,
  public.verification_documents, public.admin_actions from anon;
revoke delete, truncate on public.lawyer_profiles from authenticated;
revoke update on public.lawyer_jurisdictions, public.lawyer_practice_areas from authenticated;
revoke insert, update, delete, truncate on public.admin_actions from authenticated;

-- ---------------------------------------------------------------------------
-- 10. Storage buckets and policies
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('verification-docs', 'verification-docs', false, 10485760, array['application/pdf', 'image/jpeg', 'image/png']),
  ('lawyer-photos', 'lawyer-photos', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "Lawyers upload their own verification documents"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Lawyers and admins read verification documents"
  on storage.objects for select to authenticated
  using (bucket_id = 'verification-docs'
         and ((storage.foldername(name))[1] = (select auth.uid())::text or (select public.is_platform_admin())));
create policy "Lawyers delete their own verification documents"
  on storage.objects for delete to authenticated
  using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Lawyers replace their own verification documents"
  on storage.objects for update to authenticated
  using (bucket_id = 'verification-docs' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "Lawyers upload their own photo"
  on storage.objects for insert to authenticated
  with check (bucket_id = 'lawyer-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Lawyers replace their own photo"
  on storage.objects for update to authenticated
  using (bucket_id = 'lawyer-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "Lawyers delete their own photo"
  on storage.objects for delete to authenticated
  using (bucket_id = 'lawyer-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- ---------------------------------------------------------------------------
-- 11. Function privileges
-- ---------------------------------------------------------------------------

revoke execute on function public.is_privileged_context() from public, anon;
revoke execute on function public.is_lawyer_role(uuid) from public, anon;
revoke execute on function public.lawyer_submission_gaps(uuid) from public, anon;
revoke execute on function public.guard_lawyer_verification() from public, anon, authenticated;
revoke execute on function public.lawyer_name_change_resets_verification() from public, anon, authenticated;
revoke execute on function public.admin_set_verification(uuid, public.verification_status, text) from public, anon;
revoke execute on function public.public_lawyer_profile(uuid) from public, anon;

grant execute on function public.is_privileged_context() to authenticated, service_role;
grant execute on function public.is_lawyer_role(uuid) to authenticated, service_role;
grant execute on function public.lawyer_submission_gaps(uuid) to authenticated, service_role;
grant execute on function public.admin_set_verification(uuid, public.verification_status, text) to authenticated, service_role;
grant execute on function public.public_lawyer_profile(uuid) to authenticated, service_role;
