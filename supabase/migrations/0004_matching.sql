-- Phase C: lawyer directory and matching.
--
-- match_lawyers() is the only way clients find lawyers. It returns public columns only
-- (never phone, contact email, enrolment number or documents) for lawyers who are verified,
-- not expired and accepting clients.
--
-- Scope: for a region (e.g. Lagos State) a lawyer matches if they list that region or its
-- country ("nationwide"). For a country query (e.g. Nigeria) a lawyer also matches if they
-- list any region of that country, so "widen to the whole country" finds everyone there.
--
-- Ranking (simple and explainable, no paid placement):
--   1. scope_rank: exact jurisdiction (0), country-wide listing (1), another region in the
--      country (2)
--   2. language match first, when a language is given
--   3. response rate over the last 90 days (null until Phase D records responses; nulls last)
--   4. a tie-break that changes daily, so nobody always ranks first

create or replace function public.match_lawyers(
  p_jurisdiction_id uuid,
  p_practice_area_id uuid default null,
  p_language text default null,
  p_limit int default 5
)
returns table (
  id uuid,
  full_name text,
  headline text,
  photo_path text,
  year_of_call int,
  languages text[],
  firm_name text,
  office_city text,
  verified_at timestamptz,
  practice_areas text[],
  speaks_language boolean,
  scope_rank int,
  match_jurisdiction_id uuid,
  response_rate numeric
)
language sql
stable
security definer
set search_path = ''
as $$
  with target as (
    select j.id, j.level
    from public.jurisdictions j
    where j.id = p_jurisdiction_id and j.is_active
  ),
  scope as (
    -- the jurisdiction itself
    select t.id as jurisdiction_id, 0 as rank from target t
    union all
    -- its ancestors (country-wide listings)
    select a.jid, 1
    from target t, unnest(public.jurisdiction_scope(t.id)) as a(jid)
    where a.jid <> t.id
    union all
    -- for a country, every region inside it
    select r.id, 2
    from target t
    join public.jurisdictions r on r.parent_id = t.id
    where t.level = 'country' and r.is_active
  ),
  candidates as (
    select lj.lawyer_id, min(s.rank) as scope_rank,
           (array_agg(lj.jurisdiction_id order by s.rank))[1] as match_jurisdiction_id
    from public.lawyer_jurisdictions lj
    join scope s on s.jurisdiction_id = lj.jurisdiction_id
    group by lj.lawyer_id
  )
  select lp.id,
         p.full_name,
         lp.headline,
         lp.photo_path,
         lp.year_of_call,
         lp.languages,
         lp.firm_name,
         lp.office_city,
         lp.verified_at,
         coalesce((
           select array_agg(pa.name order by pa.sort_order)
           from public.lawyer_practice_areas lpa
           join public.practice_areas pa on pa.id = lpa.practice_area_id
           where lpa.lawyer_id = lp.id
         ), '{}'::text[]) as practice_areas,
         (p_language is not null and exists (
           select 1 from unnest(lp.languages) l where lower(l) = lower(p_language)
         )) as speaks_language,
         c.scope_rank,
         c.match_jurisdiction_id,
         null::numeric as response_rate
  from candidates c
  join public.lawyer_profiles lp on lp.id = c.lawyer_id
  join public.profiles p on p.id = lp.id
  where (select auth.uid()) is not null
    and p.role = 'lawyer'
    and lp.verification_status = 'verified'
    and (lp.verification_expires_at is null or lp.verification_expires_at > now())
    and lp.accepting_clients
    and (
      p_practice_area_id is null
      or exists (
        select 1 from public.lawyer_practice_areas lpa
        where lpa.lawyer_id = lp.id and lpa.practice_area_id = p_practice_area_id
      )
    )
  order by c.scope_rank,
           (p_language is not null and exists (
             select 1 from unnest(lp.languages) l where lower(l) = lower(p_language)
           )) desc,
           null::numeric desc nulls last,
           md5(lp.id::text || current_date::text)
  limit least(greatest(coalesce(p_limit, 5), 1), 60);
$$;

comment on function public.match_lawyers(uuid, uuid, text, int) is
  'Verified, accepting lawyers for a jurisdiction (and optional practice area), ranked by scope, language, response rate, then a daily tie-break. Public columns only.';

revoke execute on function public.match_lawyers(uuid, uuid, text, int) from public, anon;
grant execute on function public.match_lawyers(uuid, uuid, text, int) to authenticated, service_role;
