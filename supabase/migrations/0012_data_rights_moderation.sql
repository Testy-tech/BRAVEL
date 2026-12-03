-- Phase I: moderation, anonymised consent evidence and account/retention deletion.
alter table public.profiles add column is_blocked boolean not null default false;
create function public.guard_profile_block() returns trigger language plpgsql set search_path = '' as $$
begin
 if new.is_blocked is distinct from old.is_blocked and not public.is_privileged_context() then
  raise exception 'Only moderation can change account restrictions.' using errcode = '42501';
 end if; return new;
end; $$;
create trigger profiles_guard_block before update on public.profiles for each row execute function public.guard_profile_block();
create function public.account_available(p_id uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.profiles where id=p_id and not is_blocked);
$$;
revoke all on function public.account_available(uuid) from public, anon;
grant execute on function public.account_available(uuid) to authenticated, service_role;
create function public.guard_blocked_lawyer() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if not public.account_available(new.id) then new.verification_status := 'suspended'; new.accepting_clients := false; end if;
 return new;
end; $$;
create trigger zz_lawyer_block before insert or update on public.lawyer_profiles for each row execute function public.guard_blocked_lawyer();
create or replace function public.can_write_connection(p_connection_id uuid) returns boolean language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.connections c where c.id=p_connection_id and c.status='active'
 and (c.client_id=(select auth.uid()) or c.lawyer_id=(select auth.uid()))
 and public.account_available(c.client_id) and public.account_available(c.lawyer_id)
 and public.has_active_consent(c.request_id,c.lawyer_id,'contact_details'));
$$;
create function public.guard_blocked_request() returns trigger language plpgsql security definer set search_path = '' as $$
begin
 if not public.account_available(new.client_id) then raise exception 'Account unavailable.' using errcode='OF403'; end if; return new;
end; $$;
create trigger matter_requests_block before insert on public.matter_requests for each row execute function public.guard_blocked_request();

create table public.reports (
 id uuid primary key default gen_random_uuid(), reporter_id uuid references public.profiles(id) on delete set null,
 target_user_id uuid references public.profiles(id) on delete set null,
 target_message_id uuid references public.messages(id) on delete set null,
 reason text not null check(length(reason) between 10 and 2000),
 status text not null default 'open' check(status in ('open','reviewed','dismissed','actioned')),
 created_at timestamptz not null default now(), resolved_at timestamptz
);
create index reports_reporter_idx on public.reports(reporter_id);
create index reports_target_idx on public.reports(target_user_id);
create index reports_message_idx on public.reports(target_message_id);
alter table public.reports enable row level security;
create policy "Reporters and admins read reports" on public.reports for select to authenticated using (reporter_id=(select auth.uid()) or (select public.is_platform_admin()));
revoke all on public.reports from anon;
revoke insert, update, delete on public.reports from authenticated;
create function public.submit_report(p_target_user uuid, p_message uuid, p_reason text) returns uuid language plpgsql security definer set search_path='' as $$
declare uid uuid := (select auth.uid()); target uuid; rid uuid;
begin
 if uid is null or not public.account_available(uid) then raise exception 'Sign in first.' using errcode='OF403'; end if;
 if p_reason is null or length(btrim(p_reason)) not between 10 and 2000 then raise exception 'Give a reason between 10 and 2000 characters.' using errcode='OF422'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,12));
 if (select count(*) from public.reports where reporter_id=uid and created_at>now()-interval '1 day')>=10 then raise exception 'Report limit reached.' using errcode='OF429'; end if;
 if p_message is not null then
  select sender_id into target from public.messages where id=p_message and public.can_read_connection(connection_id);
 else
  select id into target from public.lawyer_profiles where id=p_target_user and verification_status='verified' and (verification_expires_at is null or verification_expires_at>now());
 end if;
 if target is null or target=uid then raise exception 'Target not available.' using errcode='OF404'; end if;
 insert into public.reports(reporter_id,target_user_id,target_message_id,reason) values(uid,target,p_message,btrim(p_reason)) returning id into rid;
 return rid;
end; $$;
create function public.moderate_report(p_report uuid,p_status text,p_block boolean,p_reason text) returns void language plpgsql security definer set search_path='' as $$
declare target uuid;
begin
 if not public.is_platform_admin() then raise exception 'Not allowed.' using errcode='OF403'; end if;
 if p_status not in ('reviewed','dismissed','actioned') or p_reason is null or length(btrim(p_reason)) not between 10 and 1000 then raise exception 'Check decision and reason.' using errcode='OF422'; end if;
 select target_user_id into target from public.reports where id=p_report for update;
 if not found then raise exception 'Report not found.' using errcode='OF404'; end if;
 if p_block then
  if target is null or target=(select auth.uid()) or exists(select 1 from public.profiles where id=target and role='platform_admin') then raise exception 'Cannot block this account.' using errcode='OF403'; end if;
  update public.profiles set is_blocked=true where id=target;
  update public.lawyer_profiles set verification_status='suspended',accepting_clients=false where id=target;
 end if;
 update public.reports set status=p_status,resolved_at=now() where id=p_report;
 insert into public.admin_actions(admin_id,action,target_table,target_id,reason) values((select auth.uid()),case when p_block then 'block_account' else 'review_report' end,'reports',p_report,p_reason);
end; $$;
revoke all on function public.submit_report(uuid,uuid,text), public.moderate_report(uuid,text,boolean,text) from public,anon;
grant execute on function public.submit_report(uuid,uuid,text), public.moderate_report(uuid,text,boolean,text) to authenticated;

-- A deliberately unlinkable record: no user, request, consent or connection identifiers.
create table public.consent_evidence (
 id uuid primary key default gen_random_uuid(), scope public.consent_scope not null,
 wording_version text not null, granted_on date not null, withdrawn_on date, archived_on date not null default current_date
);
alter table public.consent_evidence enable row level security;
revoke all on public.consent_evidence from anon,authenticated;
create function public.archive_deleted_consent() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.consent_evidence(scope,wording_version,granted_on,withdrawn_on) values(old.scope,old.wording_version,old.granted_at::date,old.withdrawn_at::date);
 return old;
end; $$;
create trigger consents_archive_deleted after delete on public.consents for each row execute function public.archive_deleted_consent();

-- Keep a closed, non-identifying connection marker for the remaining party.
alter table public.connections add column jurisdiction_id uuid references public.jurisdictions(id), add column practice_area_id uuid references public.practice_areas(id);
update public.connections c set jurisdiction_id=r.jurisdiction_id,practice_area_id=r.practice_area_id from public.matter_requests r where r.id=c.request_id;
create index connections_jurisdiction_idx on public.connections(jurisdiction_id);
create index connections_area_idx on public.connections(practice_area_id);
create function public.connection_scope_snapshot() returns trigger language plpgsql security definer set search_path='' as $$
begin select jurisdiction_id,practice_area_id into new.jurisdiction_id,new.practice_area_id from public.matter_requests where id=new.request_id; return new; end; $$;
create trigger connections_snapshot before insert on public.connections for each row execute function public.connection_scope_snapshot();
alter table public.connections alter column request_id drop not null, alter column client_id drop not null, alter column lawyer_id drop not null;
alter table public.connections drop constraint connections_request_id_fkey, drop constraint connections_client_id_fkey, drop constraint connections_lawyer_id_fkey;
alter table public.connections add foreign key(request_id) references public.matter_requests(id) on delete set null,
 add foreign key(client_id) references public.profiles(id) on delete set null,
 add foreign key(lawyer_id) references public.lawyer_profiles(id) on delete set null;
create or replace function public.my_connections()
returns table(id uuid,status public.connection_status,created_at timestamptz,closed_at timestamptz,request_id uuid,jurisdiction_id uuid,practice_area_id uuid,summary text,other_party_id uuid,other_party_name text,other_party_role text,other_party_photo_path text)
language sql stable security definer set search_path='' as $$
 select c.id,c.status,c.created_at,c.closed_at,c.request_id,coalesce(r.jurisdiction_id,c.jurisdiction_id),coalesce(r.practice_area_id,c.practice_area_id),
 case when c.client_id is null or c.lawyer_id is null then 'Account deleted. Matter details removed.' else r.summary end,
 case when c.client_id=(select auth.uid()) then c.lawyer_id else c.client_id end,
 case when c.client_id is null or c.lawyer_id is null then 'Deleted user'
 when c.client_id=(select auth.uid()) then lp_p.full_name
 when public.has_active_consent(c.request_id,c.lawyer_id,'contact_details') then cl.full_name else null end,
 case when c.client_id=(select auth.uid()) then 'lawyer' else 'client' end,
 case when c.client_id=(select auth.uid()) then lp.photo_path else null end
 from public.connections c left join public.matter_requests r on r.id=c.request_id
 left join public.profiles cl on cl.id=c.client_id left join public.lawyer_profiles lp on lp.id=c.lawyer_id
 left join public.profiles lp_p on lp_p.id=c.lawyer_id
 where c.client_id=(select auth.uid()) or c.lawyer_id=(select auth.uid()) order by c.created_at desc;
$$;
-- SQL NULL comparisons must not allow an unrelated caller to close a tombstone.
create or replace function public.close_connection(p_connection_id uuid) returns void language plpgsql security definer set search_path='' as $$
declare c public.connections;
begin
 select * into c from public.connections where id=p_connection_id for update;
 if (select auth.uid()) is null or c.id is null or (c.client_id is distinct from (select auth.uid()) and c.lawyer_id is distinct from (select auth.uid())) then raise exception 'Connection not found.' using errcode='OF404'; end if;
 if c.status='closed' then return; end if;
 update public.connections set status='closed',closed_at=now(),closed_by=(select auth.uid()) where id=c.id;
 update public.matter_requests set status='closed' where id=c.request_id and status='matched';
end; $$;

-- Called by the server only after removing storage files, before Auth deletion cascades.
create function public.erase_account_data(p_user uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 if coalesce(auth.role(),'')<>'service_role' then raise exception 'Server only.' using errcode='42501'; end if;
 update public.connections set status='closed',closed_at=coalesce(closed_at,now()) where client_id=p_user or lawyer_id=p_user;
 delete from public.messages where connection_id in (select id from public.connections where client_id=p_user or lawyer_id=p_user);
 update public.matter_requests set summary='Account deleted. Matter details removed.',budget_range=null,source_chat_id=null where client_id=p_user;
 update public.reports set reason='Personal data removed on account deletion.' where reporter_id=p_user or target_user_id=p_user;
 update public.admin_actions set reason=null where admin_id=p_user or target_id=p_user;
 delete from public.notifications where payload::text like '%' || p_user::text || '%';
end; $$;
create function public.retain_requests() returns int language plpgsql security definer set search_path='' as $$
declare n int;
begin
 delete from public.matter_requests where status in ('expired','withdrawn') and created_at<now()-interval '12 months';
 get diagnostics n=row_count; return n;
end; $$;
revoke all on function public.erase_account_data(uuid),public.retain_requests() from public,anon,authenticated;
grant execute on function public.erase_account_data(uuid),public.retain_requests() to service_role;
revoke all on function public.guard_profile_block(),public.guard_blocked_lawyer(),public.guard_blocked_request(),public.archive_deleted_consent(),public.connection_scope_snapshot() from public,anon,authenticated;
