-- Follow-up audit: close concurrent storage writes during deletion, and permit omitted report targets.
create policy "Available accounts upload" on storage.objects as restrictive for insert to authenticated
 with check (public.account_available((select auth.uid())));
create policy "Available accounts update uploads" on storage.objects as restrictive for update to authenticated
 using (public.account_available((select auth.uid()))) with check (public.account_available((select auth.uid())));
create function public.guard_blocked_connection() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if not public.account_available(new.client_id) or not public.account_available(new.lawyer_id) then
 raise exception 'An account is unavailable.' using errcode='OF403'; end if; return new;
end; $$;
create trigger connections_available before insert on public.connections for each row execute function public.guard_blocked_connection();
revoke all on function public.guard_blocked_connection() from public,anon,authenticated;
create or replace function public.submit_report(p_target_user uuid default null, p_message uuid default null, p_reason text default null) returns uuid language plpgsql security definer set search_path='' as $$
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
