-- Fix for 0008: the "Lawyers read shared conversations" policy called has_active_consent(), which
-- signed-in users may not execute (it is kept private so nobody can probe arbitrary consents), so
-- every read of chat_messages failed. Replace it with a narrow helper that only answers
-- "may the current user read this chat as a lawyer with chat_history consent?".

drop policy "Lawyers read shared conversations" on public.chat_messages;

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
    join public.consents c on c.request_id = r.id
    where r.source_chat_id = p_chat_id
      and c.lawyer_id = (select auth.uid())
      and c.scope = 'chat_history'
      and c.withdrawn_at is null
  );
$$;

revoke execute on function public.can_read_shared_chat(uuid) from public, anon;
grant execute on function public.can_read_shared_chat(uuid) to authenticated;

create policy "Lawyers read shared conversations"
  on public.chat_messages for select to authenticated
  using (public.can_read_shared_chat(chat_messages.chat_id));
