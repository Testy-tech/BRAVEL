-- Phase G: clients can share an (already anonymised) Q&A conversation with the lawyers on a request.
--
-- * matter_requests.source_chat_id links the request to the client's client_qa chat.
-- * attach_chat_to_request() records one chat_history consent per current recipient and sets the link.
--   Only the client who owns both the request and the chat can call it.
-- * Lawyers read that chat's messages only while their chat_history consent is active.

alter table public.matter_requests
  add constraint matter_requests_source_chat_fk
  foreign key (source_chat_id) references public.chats (id) on delete set null;

create or replace function public.attach_chat_to_request(p_request_id uuid, p_chat_id uuid, p_wording_version text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'Sign in first.' using errcode = 'OF403';
  end if;
  if not exists (select 1 from public.matter_requests r where r.id = p_request_id and r.client_id = uid and r.status = 'open') then
    raise exception 'Request not found.' using errcode = 'OF404';
  end if;
  if not exists (select 1 from public.chats c where c.id = p_chat_id and c.user_id = uid and c.mode = 'client_qa') then
    raise exception 'Conversation not found.' using errcode = 'OF404';
  end if;
  if p_wording_version is null or char_length(p_wording_version) not between 1 and 60 then
    raise exception 'Missing consent wording.' using errcode = 'OF422';
  end if;

  update public.matter_requests set source_chat_id = p_chat_id where id = p_request_id;

  insert into public.consents (client_id, lawyer_id, request_id, scope, wording_version)
  select uid, rr.lawyer_id, p_request_id, 'chat_history', p_wording_version
  from public.request_recipients rr
  where rr.request_id = p_request_id
    and not public.has_active_consent(p_request_id, rr.lawyer_id, 'chat_history');
end;
$$;

revoke execute on function public.attach_chat_to_request(uuid, uuid, text) from public, anon;
grant execute on function public.attach_chat_to_request(uuid, uuid, text) to authenticated;

-- Lawyers: read a shared conversation while consent lasts.
create policy "Lawyers read shared conversations"
  on public.chat_messages for select to authenticated
  using (
    exists (
      select 1
      from public.matter_requests r
      where r.source_chat_id = chat_messages.chat_id
        and public.has_active_consent(r.id, (select auth.uid()), 'chat_history')
    )
  );
