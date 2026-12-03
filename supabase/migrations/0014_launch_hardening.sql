-- Shared rate limits work across serverless instances; keys are HMAC hashes, never raw email/IP.
create table public.rate_limit_buckets (
 key text primary key check(length(key) between 1 and 160), hits int not null,
 resets_at timestamptz not null
);
alter table public.rate_limit_buckets enable row level security;
revoke all on public.rate_limit_buckets from anon,authenticated;
create function public.take_rate_limit(p_key text,p_limit int,p_seconds int) returns boolean language plpgsql security definer set search_path='' as $$
declare n int;
begin
 if p_key is null or length(p_key)>160 or p_limit not between 1 and 10000 or p_seconds not between 1 and 86400 then raise exception 'Invalid limit.'; end if;
 insert into public.rate_limit_buckets(key,hits,resets_at) values(p_key,1,now()+make_interval(secs=>p_seconds))
 on conflict(key) do update set hits=case when rate_limit_buckets.resets_at<=now() then 1 else rate_limit_buckets.hits+1 end,
 resets_at=case when rate_limit_buckets.resets_at<=now() then now()+make_interval(secs=>p_seconds) else rate_limit_buckets.resets_at end
 returning hits into n;
 return n<=p_limit;
end; $$;
-- Reserve a usage slot before making a provider call, under a per-user lock.
create function public.reserve_ai_turn(p_user uuid,p_kind text,p_limit int) returns uuid language plpgsql security definer set search_path='' as $$
declare rid uuid;
begin
 if p_kind not in ('research','client_qa','summarise') or p_limit not between 1 and 100 then raise exception 'Invalid usage request.'; end if;
 if not public.account_available(p_user) then raise exception 'Account unavailable.' using errcode='OF403'; end if;
 perform pg_advisory_xact_lock(hashtextextended(p_user::text||p_kind,14));
 if (select count(*) from public.ai_usage where user_id=p_user and kind=p_kind and created_at>=date_trunc('day',now() at time zone 'utc') at time zone 'utc')>=p_limit then return null; end if;
 insert into public.ai_usage(user_id,kind,called_llm) values(p_user,p_kind,false) returning id into rid;
 return rid;
end; $$;
revoke all on function public.take_rate_limit(text,int,int),public.reserve_ai_turn(uuid,text,int) from public,anon,authenticated;
grant execute on function public.take_rate_limit(text,int,int),public.reserve_ai_turn(uuid,text,int) to service_role;
select cron.schedule('prune-rate-limits','23 3 * * *', $job$delete from public.rate_limit_buckets where resets_at < now()-interval '1 day'$job$);
-- FK indexes used by deletion and moderation.
create index if not exists connections_request_idx on public.connections(request_id);
create index if not exists connections_closed_by_idx on public.connections(closed_by);
create index if not exists messages_sender_idx on public.messages(sender_id);
create index if not exists consents_lawyer_idx on public.consents(lawyer_id);
create index if not exists request_recipients_request_idx on public.request_recipients(request_id);
