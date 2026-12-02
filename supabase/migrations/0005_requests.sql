-- Phase D: matter requests, consent and connections.
--
-- Privacy model:
-- - A client describes a matter and sends it to 1–3 lawyers who came out of match_lawyers().
--   Each send writes a "summary" consent. Lawyers never read matter_requests or consents
--   directly: they see only lawyer_request_inbox(), which has no client name, email or phone,
--   and only while that consent is active.
-- - When a lawyer accepts, the client confirms: that writes a "contact_details" consent and
--   creates a connection. Only then can either side call connection_contacts().
-- - Consents are append-only. The only change ever allowed is setting withdrawn_at, once,
--   through withdraw_consent() / withdraw_request().
-- - Every write goes through the security definer functions below; tables have no insert,
--   update or delete policies for signed-in users.
--
-- Errors use custom SQLSTATEs the app maps to messages:
--   OF403 not allowed, OF404 not found, OF409 wrong state, OF422 invalid input, OF429 rate limit.

-- ---------------------------------------------------------------------------
-- 1. Types
-- ---------------------------------------------------------------------------

create type public.request_urgency as enum ('low', 'normal', 'urgent');
create type public.request_status as enum ('open', 'matched', 'closed', 'withdrawn', 'expired');
create type public.recipient_status as enum ('sent', 'viewed', 'accepted', 'declined', 'expired', 'withdrawn');
create type public.consent_scope as enum ('summary', 'contact_details', 'chat_history');
create type public.connection_status as enum ('active', 'closed');

-- ---------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------

create table public.matter_requests (
  id               uuid primary key default gen_random_uuid(),
  client_id        uuid not null references public.profiles (id) on delete cascade,
  jurisdiction_id  uuid not null references public.jurisdictions (id) on delete restrict,
  practice_area_id uuid not null references public.practice_areas (id) on delete restrict,
  summary          text not null check (char_length(summary) between 30 and 1500),
  urgency          public.request_urgency not null default 'normal',
  budget_range     text check (budget_range is null or char_length(budget_range) <= 100),
  status           public.request_status not null default 'open',
  source_chat_id   uuid, -- foreign key added in Phase G
  created_at       timestamptz not null default now(),
  expires_at       timestamptz not null default now() + interval '72 hours',
  updated_at       timestamptz not null default now()
);
create index matter_requests_client_idx on public.matter_requests (client_id, created_at desc);
create index matter_requests_open_expiry_idx on public.matter_requests (expires_at) where status = 'open';

create trigger matter_requests_updated_at
  before update on public.matter_requests
  for each row execute function public.set_updated_at();

create table public.request_recipients (
  id             uuid primary key default gen_random_uuid(),
  request_id     uuid not null references public.matter_requests (id) on delete cascade,
  lawyer_id      uuid not null references public.lawyer_profiles (id) on delete cascade,
  status         public.recipient_status not null default 'sent',
  created_at     timestamptz not null default now(),
  viewed_at      timestamptz,
  responded_at   timestamptz,
  decline_reason text check (decline_reason is null or char_length(decline_reason) <= 500),
  unique (request_id, lawyer_id)
);
create index request_recipients_lawyer_idx on public.request_recipients (lawyer_id, created_at desc);

create table public.consents (
  id              uuid primary key default gen_random_uuid(),
  client_id       uuid not null references public.profiles (id) on delete cascade,
  lawyer_id       uuid not null references public.lawyer_profiles (id) on delete cascade,
  request_id      uuid not null references public.matter_requests (id) on delete cascade,
  scope           public.consent_scope not null,
  wording_version text not null check (char_length(wording_version) between 1 and 60),
  granted_at      timestamptz not null default now(),
  withdrawn_at    timestamptz,
  check (withdrawn_at is null or withdrawn_at >= granted_at)
);
create index consents_lookup_idx on public.consents (request_id, lawyer_id, scope) where withdrawn_at is null;
create index consents_client_idx on public.consents (client_id, granted_at desc);

comment on table public.consents is
  'Append-only consent log. Rows are never deleted by the app; withdrawn_at is set once.';

create table public.connections (
  id         uuid primary key default gen_random_uuid(),
  request_id uuid not null references public.matter_requests (id) on delete cascade,
  client_id  uuid not null references public.profiles (id) on delete cascade,
  lawyer_id  uuid not null references public.lawyer_profiles (id) on delete cascade,
  status     public.connection_status not null default 'active',
  created_at timestamptz not null default now(),
  closed_at  timestamptz,
  closed_by  uuid references public.profiles (id) on delete set null,
  unique (request_id, lawyer_id)
);
create index connections_client_idx on public.connections (client_id, created_at desc);
create index connections_lawyer_idx on public.connections (lawyer_id, created_at desc);

-- Consents: once withdrawn, a row can never change again; nothing but withdrawn_at may change.
create or replace function public.guard_consent_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.withdrawn_at is not null then
    raise exception 'This consent was already withdrawn.' using errcode = 'OF409';
  end if;
  if new.id <> old.id or new.client_id <> old.client_id or new.lawyer_id <> old.lawyer_id
     or new.request_id <> old.request_id or new.scope <> old.scope
     or new.wording_version <> old.wording_version or new.granted_at <> old.granted_at then
    raise exception 'Consents cannot be changed, only withdrawn.' using errcode = 'OF403';
  end if;
  return new;
end;
$$;

create trigger consents_guard_update
  before update on public.consents
  for each row execute function public.guard_consent_update();

create or replace function public.guard_consent_delete()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Account deletion cascades are allowed: by then the request, the client or the lawyer row
  -- is already gone.
  if exists (select 1 from public.matter_requests r where r.id = old.request_id)
     and exists (select 1 from public.profiles p where p.id = old.client_id)
     and exists (select 1 from public.lawyer_profiles lp where lp.id = old.lawyer_id) then
    raise exception 'Consents are never deleted.' using errcode = 'OF403';
  end if;
  return old;
end;
$$;

create trigger consents_guard_delete
  before delete on public.consents
  for each row execute function public.guard_consent_delete();

-- ---------------------------------------------------------------------------
-- 3. Helpers
-- ---------------------------------------------------------------------------

create or replace function public.has_active_consent(p_request_id uuid, p_lawyer_id uuid, p_scope public.consent_scope)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.consents c
    where c.request_id = p_request_id and c.lawyer_id = p_lawyer_id
      and c.scope = p_scope and c.withdrawn_at is null
  );
$$;

-- Share of requests a lawyer answered (accepted or declined) over the last 90 days.
-- Null below 3 requests, so new lawyers are not penalised.
create or replace function public.lawyer_response_rate(p_lawyer_id uuid)
returns numeric
language sql
stable
security definer
set search_path = ''
as $$
  select case when count(*) < 3 then null
              else round(count(*) filter (where rr.status in ('accepted', 'declined'))::numeric / count(*), 3)
         end
  from public.request_recipients rr
  where rr.lawyer_id = p_lawyer_id
    and rr.created_at > now() - interval '90 days'
    and rr.status <> 'withdrawn';
$$;

-- match_lawyers() now uses the response rate (same signature and behaviour as 0004 otherwise).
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
    select t.id as jurisdiction_id, 0 as rank from target t
    union all
    select a.jid, 1
    from target t, unnest(public.jurisdiction_scope(t.id)) as a(jid)
    where a.jid <> t.id
    union all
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
  ),
  ranked as (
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
           public.lawyer_response_rate(lp.id) as response_rate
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
  )
  select * from ranked
  order by ranked.scope_rank,
           ranked.speaks_language desc,
           ranked.response_rate desc nulls last,
           md5(ranked.id::text || current_date::text)
  limit least(greatest(coalesce(p_limit, 5), 1), 60);
$$;

-- ---------------------------------------------------------------------------
-- 4. Client functions
-- ---------------------------------------------------------------------------

-- Shared by create_matter_request() and send_request(). Not callable directly.
create or replace function public._send_to_lawyers(p_request_id uuid, p_lawyer_ids uuid[], p_wording_version text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.matter_requests;
  lid uuid;
  open_count int;
  wanted int := coalesce(cardinality(p_lawyer_ids), 0);
begin
  select * into r from public.matter_requests where id = p_request_id for update;
  if r.id is null or r.client_id <> (select auth.uid()) then
    raise exception 'Request not found.' using errcode = 'OF404';
  end if;
  if r.status <> 'open' or r.expires_at <= now() then
    raise exception 'This request is no longer open.' using errcode = 'OF409';
  end if;
  if wanted < 1 or wanted > 3 then
    raise exception 'Choose between one and three lawyers.' using errcode = 'OF422';
  end if;
  if p_wording_version is null or char_length(p_wording_version) = 0 then
    raise exception 'Consent is required.' using errcode = 'OF422';
  end if;

  select count(*) into open_count
  from public.request_recipients rr
  where rr.request_id = r.id and rr.status in ('sent', 'viewed', 'accepted');
  if open_count + wanted > 3 then
    raise exception 'A request can be with at most three lawyers at a time.' using errcode = 'OF429';
  end if;

  foreach lid in array p_lawyer_ids loop
    if exists (select 1 from public.request_recipients rr where rr.request_id = r.id and rr.lawyer_id = lid) then
      raise exception 'This request was already sent to one of these lawyers.' using errcode = 'OF409';
    end if;
    if not exists (
      select 1 from public.match_lawyers(r.jurisdiction_id, r.practice_area_id, null, 60) m where m.id = lid
    ) then
      raise exception 'One of these lawyers is not available for this request.' using errcode = 'OF422';
    end if;
    insert into public.request_recipients (request_id, lawyer_id) values (r.id, lid);
    insert into public.consents (client_id, lawyer_id, request_id, scope, wording_version)
    values (r.client_id, lid, r.id, 'summary', p_wording_version);
  end loop;

  return wanted;
end;
$$;

-- Creates a request and sends it in one step, so nothing is stored until the client consents.
create or replace function public.create_matter_request(
  p_jurisdiction_id uuid,
  p_practice_area_id uuid,
  p_summary text,
  p_urgency public.request_urgency,
  p_budget_range text,
  p_lawyer_ids uuid[],
  p_wording_version text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
  new_id uuid;
begin
  if uid is null or not exists (select 1 from public.profiles p where p.id = uid and p.role = 'client') then
    raise exception 'Only clients can send requests.' using errcode = 'OF403';
  end if;
  if (select count(*) from public.matter_requests m where m.client_id = uid and m.created_at > now() - interval '24 hours') >= 5 then
    raise exception 'You can send up to five requests a day. Please try again tomorrow.' using errcode = 'OF429';
  end if;
  if not exists (select 1 from public.jurisdictions j where j.id = p_jurisdiction_id and j.is_active) then
    raise exception 'Choose a jurisdiction.' using errcode = 'OF422';
  end if;

  insert into public.matter_requests (client_id, jurisdiction_id, practice_area_id, summary, urgency, budget_range)
  values (uid, p_jurisdiction_id, p_practice_area_id, btrim(p_summary), coalesce(p_urgency, 'normal'), nullif(btrim(p_budget_range), ''))
  returning id into new_id;

  perform public._send_to_lawyers(new_id, p_lawyer_ids, p_wording_version);
  return new_id;
end;
$$;

-- Sends an open request to more lawyers (keeps the three-at-a-time limit).
create or replace function public.send_request(p_request_id uuid, p_lawyer_ids uuid[], p_wording_version text)
returns int
language plpgsql
security definer
set search_path = ''
as $$
begin
  return public._send_to_lawyers(p_request_id, p_lawyer_ids, p_wording_version);
end;
$$;

-- After a lawyer accepts: the client agrees to share contact details and the connection opens.
create or replace function public.confirm_connection(p_recipient_id uuid, p_wording_version text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  rr public.request_recipients;
  r public.matter_requests;
  conn_id uuid;
begin
  select * into rr from public.request_recipients where id = p_recipient_id for update;
  select * into r from public.matter_requests where id = rr.request_id for update;
  if rr.id is null or r.client_id <> (select auth.uid()) then
    raise exception 'Request not found.' using errcode = 'OF404';
  end if;
  if rr.status <> 'accepted' then
    raise exception 'This lawyer has not accepted yet.' using errcode = 'OF409';
  end if;
  if r.status <> 'open' then
    raise exception 'This request is no longer open.' using errcode = 'OF409';
  end if;
  if not public.has_active_consent(r.id, rr.lawyer_id, 'summary') then
    raise exception 'Consent for this lawyer was withdrawn.' using errcode = 'OF409';
  end if;
  if p_wording_version is null or char_length(p_wording_version) = 0 then
    raise exception 'Consent is required.' using errcode = 'OF422';
  end if;

  insert into public.consents (client_id, lawyer_id, request_id, scope, wording_version)
  values (r.client_id, rr.lawyer_id, r.id, 'contact_details', p_wording_version);

  insert into public.connections (request_id, client_id, lawyer_id)
  values (r.id, r.client_id, rr.lawyer_id)
  returning id into conn_id;

  -- The other lawyers are released; their summary consent ends too.
  update public.request_recipients
     set status = 'withdrawn'
   where request_id = r.id and id <> rr.id and status in ('sent', 'viewed', 'accepted');
  update public.consents
     set withdrawn_at = now()
   where request_id = r.id and lawyer_id <> rr.lawyer_id and scope = 'summary' and withdrawn_at is null;

  update public.matter_requests set status = 'matched' where id = r.id;
  return conn_id;
end;
$$;

-- Withdraws one consent. Summary: that lawyer loses the request. Contact details: the
-- connection closes and neither side can see the other's contact details any more.
create or replace function public.withdraw_consent(p_consent_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.consents;
begin
  select * into c from public.consents where id = p_consent_id for update;
  if c.id is null or c.client_id <> (select auth.uid()) then
    raise exception 'Consent not found.' using errcode = 'OF404';
  end if;
  if c.withdrawn_at is not null then
    return;
  end if;

  update public.consents set withdrawn_at = now() where id = c.id;

  if c.scope = 'summary' then
    update public.request_recipients
       set status = 'withdrawn'
     where request_id = c.request_id and lawyer_id = c.lawyer_id and status in ('sent', 'viewed', 'accepted');
  elsif c.scope = 'contact_details' then
    update public.connections
       set status = 'closed', closed_at = now(), closed_by = c.client_id
     where request_id = c.request_id and lawyer_id = c.lawyer_id and status = 'active';
  end if;
end;
$$;

-- Withdraws a whole open request: every lawyer loses access at once.
create or replace function public.withdraw_request(p_request_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.matter_requests;
begin
  select * into r from public.matter_requests where id = p_request_id for update;
  if r.id is null or r.client_id <> (select auth.uid()) then
    raise exception 'Request not found.' using errcode = 'OF404';
  end if;
  if r.status <> 'open' then
    raise exception 'Only open requests can be withdrawn.' using errcode = 'OF409';
  end if;

  update public.matter_requests set status = 'withdrawn' where id = r.id;
  update public.request_recipients set status = 'withdrawn'
   where request_id = r.id and status in ('sent', 'viewed', 'accepted');
  update public.consents set withdrawn_at = now()
   where request_id = r.id and scope = 'summary' and withdrawn_at is null;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. Lawyer functions
-- ---------------------------------------------------------------------------

-- The lawyer's view of requests: no client name, email or phone, ever. Only rows with an
-- active summary consent are returned.
create or replace function public.lawyer_request_inbox()
returns table (
  recipient_id uuid,
  request_id uuid,
  status public.recipient_status,
  jurisdiction_id uuid,
  practice_area_id uuid,
  urgency public.request_urgency,
  summary text,
  budget_range text,
  sent_at timestamptz,
  expires_at timestamptz,
  viewed_at timestamptz,
  responded_at timestamptz,
  decline_reason text,
  request_status public.request_status,
  connection_id uuid
)
language sql
stable
security definer
set search_path = ''
as $$
  select rr.id, r.id, rr.status, r.jurisdiction_id, r.practice_area_id, r.urgency, r.summary,
         r.budget_range, rr.created_at, r.expires_at, rr.viewed_at, rr.responded_at,
         rr.decline_reason, r.status,
         (select c.id from public.connections c where c.request_id = r.id and c.lawyer_id = rr.lawyer_id)
  from public.request_recipients rr
  join public.matter_requests r on r.id = rr.request_id
  where rr.lawyer_id = (select auth.uid())
    and public.has_active_consent(r.id, rr.lawyer_id, 'summary')
  order by rr.created_at desc;
$$;

create or replace function public.mark_request_viewed(p_recipient_id uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.request_recipients
     set status = 'viewed', viewed_at = now()
   where id = p_recipient_id
     and lawyer_id = (select auth.uid())
     and status = 'sent'
     and public.has_active_consent(request_id, lawyer_id, 'summary');
$$;

create or replace function public.respond_to_request(p_recipient_id uuid, p_accept boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  rr public.request_recipients;
  r public.matter_requests;
begin
  select * into rr from public.request_recipients where id = p_recipient_id for update;
  if rr.id is null or rr.lawyer_id <> (select auth.uid()) then
    raise exception 'Request not found.' using errcode = 'OF404';
  end if;
  select * into r from public.matter_requests where id = rr.request_id;
  if not public.has_active_consent(r.id, rr.lawyer_id, 'summary') then
    raise exception 'Request not found.' using errcode = 'OF404';
  end if;
  if rr.status not in ('sent', 'viewed') then
    raise exception 'You have already answered this request.' using errcode = 'OF409';
  end if;
  if r.status <> 'open' or r.expires_at <= now() then
    raise exception 'This request has closed or expired.' using errcode = 'OF409';
  end if;

  update public.request_recipients
     set status = case when p_accept then 'accepted'::public.recipient_status else 'declined'::public.recipient_status end,
         responded_at = now(),
         viewed_at = coalesce(viewed_at, now()),
         decline_reason = case when p_accept then null else nullif(left(btrim(coalesce(p_reason, '')), 500), '') end
   where id = rr.id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Both sides
-- ---------------------------------------------------------------------------

-- Public card data for lawyers on the caller's own requests or connections (names show even
-- if a lawyer's verification later lapses), plus any currently verified lawyer.
create or replace function public.lawyer_cards(p_ids uuid[])
returns table (id uuid, full_name text, headline text, photo_path text, office_city text)
language sql
stable
security definer
set search_path = ''
as $$
  select lp.id, p.full_name, lp.headline, lp.photo_path, lp.office_city
  from public.lawyer_profiles lp
  join public.profiles p on p.id = lp.id
  where lp.id = any(p_ids)
    and (select auth.uid()) is not null
    and (
      (lp.verification_status = 'verified' and (lp.verification_expires_at is null or lp.verification_expires_at > now()))
      or exists (
        select 1 from public.request_recipients rr
        join public.matter_requests r on r.id = rr.request_id
        where rr.lawyer_id = lp.id and r.client_id = (select auth.uid())
      )
    );
$$;

-- The caller's connections with the other party's name (a client's name is hidden from the
-- lawyer once the client withdraws contact consent). Contact details are separate.
create or replace function public.my_connections()
returns table (
  id uuid,
  status public.connection_status,
  created_at timestamptz,
  closed_at timestamptz,
  request_id uuid,
  jurisdiction_id uuid,
  practice_area_id uuid,
  summary text,
  other_party_id uuid,
  other_party_name text,
  other_party_role text,
  other_party_photo_path text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.id, c.status, c.created_at, c.closed_at, r.id, r.jurisdiction_id, r.practice_area_id,
         r.summary,
         case when c.client_id = (select auth.uid()) then c.lawyer_id else c.client_id end,
         case when c.client_id = (select auth.uid()) then lp_p.full_name
              when public.has_active_consent(c.request_id, c.lawyer_id, 'contact_details') then cl.full_name
              else null end,
         case when c.client_id = (select auth.uid()) then 'lawyer' else 'client' end,
         case when c.client_id = (select auth.uid()) then lp.photo_path else null end
  from public.connections c
  join public.matter_requests r on r.id = c.request_id
  join public.profiles cl on cl.id = c.client_id
  join public.lawyer_profiles lp on lp.id = c.lawyer_id
  join public.profiles lp_p on lp_p.id = c.lawyer_id
  where c.client_id = (select auth.uid()) or c.lawyer_id = (select auth.uid())
  order by c.created_at desc;
$$;

-- The other party's contact details: only for an active connection the caller belongs to,
-- while the client's contact_details consent stands.
create or replace function public.connection_contacts(p_connection_id uuid)
returns table (full_name text, email text, phone text, firm_name text, office_city text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case when c.client_id = (select auth.uid()) then lp_p.full_name else cl.full_name end,
    case when c.client_id = (select auth.uid()) then coalesce(lp.contact_email, lu.email) else cu.email end::text,
    case when c.client_id = (select auth.uid()) then lp.phone else null end,
    case when c.client_id = (select auth.uid()) then lp.firm_name else null end,
    case when c.client_id = (select auth.uid()) then lp.office_city else null end
  from public.connections c
  join public.profiles cl on cl.id = c.client_id
  join auth.users cu on cu.id = c.client_id
  join public.lawyer_profiles lp on lp.id = c.lawyer_id
  join public.profiles lp_p on lp_p.id = c.lawyer_id
  join auth.users lu on lu.id = c.lawyer_id
  where c.id = p_connection_id
    and c.status = 'active'
    and (c.client_id = (select auth.uid()) or c.lawyer_id = (select auth.uid()))
    and public.has_active_consent(c.request_id, c.lawyer_id, 'contact_details');
$$;

create or replace function public.close_connection(p_connection_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.connections;
begin
  select * into c from public.connections where id = p_connection_id for update;
  if c.id is null or (c.client_id <> (select auth.uid()) and c.lawyer_id <> (select auth.uid())) then
    raise exception 'Connection not found.' using errcode = 'OF404';
  end if;
  if c.status = 'closed' then
    return;
  end if;
  update public.connections set status = 'closed', closed_at = now(), closed_by = (select auth.uid()) where id = c.id;
  update public.matter_requests set status = 'closed' where id = c.request_id and status = 'matched';
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. Expiry (hourly with pg_cron)
-- ---------------------------------------------------------------------------

create or replace function public.expire_requests()
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  with expired as (
    update public.matter_requests
       set status = 'expired'
     where status = 'open' and expires_at <= now()
    returning id
  )
  select count(*) into n from expired;

  update public.request_recipients rr
     set status = 'expired'
    from public.matter_requests r
   where r.id = rr.request_id and r.status = 'expired' and rr.status in ('sent', 'viewed', 'accepted');

  return n;
end;
$$;

create extension if not exists pg_cron with schema pg_catalog;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'expire-matter-requests') then
    perform cron.unschedule('expire-matter-requests');
  end if;
  perform cron.schedule('expire-matter-requests', '7 * * * *', 'select public.expire_requests()');
end;
$$;

-- ---------------------------------------------------------------------------
-- 8. Row Level Security (read-only for signed-in users; writes go through functions)
-- ---------------------------------------------------------------------------

alter table public.matter_requests enable row level security;
alter table public.request_recipients enable row level security;
alter table public.consents enable row level security;
alter table public.connections enable row level security;

create policy "Clients read their own requests"
  on public.matter_requests for select to authenticated
  using (client_id = (select auth.uid()));
create policy "Admins read requests"
  on public.matter_requests for select to authenticated
  using ((select public.is_platform_admin()));

create policy "Clients read recipients of their requests"
  on public.request_recipients for select to authenticated
  using (exists (select 1 from public.matter_requests r where r.id = request_id and r.client_id = (select auth.uid())));
create policy "Admins read recipients"
  on public.request_recipients for select to authenticated
  using ((select public.is_platform_admin()));

create policy "Clients read their own consents"
  on public.consents for select to authenticated
  using (client_id = (select auth.uid()));
create policy "Admins read consents"
  on public.consents for select to authenticated
  using ((select public.is_platform_admin()));

create policy "Parties read their connections"
  on public.connections for select to authenticated
  using (client_id = (select auth.uid()) or lawyer_id = (select auth.uid()));
create policy "Admins read connections"
  on public.connections for select to authenticated
  using ((select public.is_platform_admin()));

-- ---------------------------------------------------------------------------
-- 9. Grants
-- ---------------------------------------------------------------------------

revoke all on public.matter_requests, public.request_recipients, public.consents, public.connections from anon;
revoke insert, update, delete on public.matter_requests, public.request_recipients, public.consents, public.connections from authenticated;
grant select on public.matter_requests, public.request_recipients, public.consents, public.connections to authenticated;

revoke execute on function public.guard_consent_update() from public, anon, authenticated;
revoke execute on function public.guard_consent_delete() from public, anon, authenticated;
revoke execute on function public.has_active_consent(uuid, uuid, public.consent_scope) from public, anon, authenticated;
revoke execute on function public.lawyer_response_rate(uuid) from public, anon, authenticated;
revoke execute on function public._send_to_lawyers(uuid, uuid[], text) from public, anon, authenticated;
revoke execute on function public.expire_requests() from public, anon, authenticated;

revoke execute on function public.create_matter_request(uuid, uuid, text, public.request_urgency, text, uuid[], text) from public, anon;
revoke execute on function public.send_request(uuid, uuid[], text) from public, anon;
revoke execute on function public.confirm_connection(uuid, text) from public, anon;
revoke execute on function public.withdraw_consent(uuid) from public, anon;
revoke execute on function public.withdraw_request(uuid) from public, anon;
revoke execute on function public.lawyer_request_inbox() from public, anon;
revoke execute on function public.mark_request_viewed(uuid) from public, anon;
revoke execute on function public.respond_to_request(uuid, boolean, text) from public, anon;
revoke execute on function public.lawyer_cards(uuid[]) from public, anon;
revoke execute on function public.my_connections() from public, anon;
revoke execute on function public.connection_contacts(uuid) from public, anon;
revoke execute on function public.close_connection(uuid) from public, anon;

grant execute on function public.create_matter_request(uuid, uuid, text, public.request_urgency, text, uuid[], text) to authenticated;
grant execute on function public.send_request(uuid, uuid[], text) to authenticated;
grant execute on function public.confirm_connection(uuid, text) to authenticated;
grant execute on function public.withdraw_consent(uuid) to authenticated;
grant execute on function public.withdraw_request(uuid) to authenticated;
grant execute on function public.lawyer_request_inbox() to authenticated;
grant execute on function public.mark_request_viewed(uuid) to authenticated;
grant execute on function public.respond_to_request(uuid, boolean, text) to authenticated;
grant execute on function public.lawyer_cards(uuid[]) to authenticated;
grant execute on function public.my_connections() to authenticated;
grant execute on function public.connection_contacts(uuid) to authenticated;
grant execute on function public.close_connection(uuid) to authenticated;
grant execute on function public.expire_requests() to service_role;
