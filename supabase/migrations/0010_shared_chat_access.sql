-- Phase G: tighten shared-conversation access.
-- * A shared conversation is context for the summary, so a lawyer may read it only while BOTH
--   their chat_history and summary consents are active.
-- * Withdrawing a request, or a lawyer's summary consent, also withdraws chat_history.
-- * shared_chat_for_recipient() returns the (anonymised) conversation for one inbox item.

create or replace function public.can_read_shared_chat(p_chat_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.matter_requests r
    where r.source_chat_id = p_chat_id
      and public.has_active_consent(r.id, (select auth.uid()), 'chat_history')
      and public.has_active_consent(r.id, (select auth.uid()), 'summary')
  );
$$;

create or replace function public.shared_chat_for_recipient(p_recipient_id uuid)
returns table (role public.chat_role, content text, created_at timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select m.role, m.content, m.created_at
  from public.request_recipients rr
  join public.matter_requests r on r.id = rr.request_id
  join public.chat_messages m on m.chat_id = r.source_chat_id
  where rr.id = p_recipient_id
    and rr.lawyer_id = (select auth.uid())
    and public.has_active_consent(r.id, rr.lawyer_id, 'chat_history')
    and public.has_active_consent(r.id, rr.lawyer_id, 'summary')
    and m.status <> 'error'
  order by m.created_at;
$$;

revoke execute on function public.shared_chat_for_recipient(uuid) from public, anon;
grant execute on function public.shared_chat_for_recipient(uuid) to authenticated;

-- Withdrawals cascade to the shared conversation.
create or replace function public.withdraw_chat_with_summary()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.scope = 'summary' and new.withdrawn_at is not null and old.withdrawn_at is null then
    update public.consents
       set withdrawn_at = new.withdrawn_at
     where request_id = new.request_id and lawyer_id = new.lawyer_id
       and scope = 'chat_history' and withdrawn_at is null;
  end if;
  return new;
end;
$$;

create trigger consents_withdraw_chat_with_summary
  after update of withdrawn_at on public.consents
  for each row execute function public.withdraw_chat_with_summary();

revoke execute on function public.withdraw_chat_with_summary() from public, anon, authenticated;
