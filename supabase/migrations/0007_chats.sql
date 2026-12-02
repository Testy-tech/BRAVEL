-- Phase F: research chats (lawyers) and, in Phase G, plain-language Q&A (clients).
--
-- Design:
-- * A chat belongs to one user and one jurisdiction. Mode depends on role: research for lawyers
--   (and admins), client_qa for clients. Users create, rename and delete their own chats.
-- * Messages are written only by the server (service role) after it has checked ownership.
--   Users can read their own messages but cannot insert or edit them, so nobody can plant an
--   "assistant" answer with made-up citations, even in their own chat.
-- * chat_usage_today() counts the user's questions since midnight UTC, for the daily limit.

create type public.chat_mode as enum ('research', 'client_qa');
create type public.chat_role as enum ('user', 'assistant');
create type public.chat_message_status as enum ('ok', 'no_sources', 'error');

-- ---------------------------------------------------------------------------
-- chats
-- ---------------------------------------------------------------------------

create table public.chats (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  jurisdiction_id uuid not null references public.jurisdictions (id),
  mode            public.chat_mode not null,
  title           text not null default 'New chat' check (char_length(title) between 1 and 120),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);
create index chats_user_idx on public.chats (user_id, updated_at desc);

create trigger chats_updated_at
  before update on public.chats
  for each row execute function public.set_updated_at();

alter table public.chats enable row level security;

create policy "Users read their chats"
  on public.chats for select to authenticated
  using (user_id = (select auth.uid()));

-- Research is for lawyers and admins; client Q&A is for clients.
create policy "Users create chats for their role"
  on public.chats for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and (
          (chats.mode = 'research' and p.role in ('lawyer', 'firm_admin', 'platform_admin'))
          or (chats.mode = 'client_qa' and p.role = 'client')
        )
    )
  );

create policy "Users rename their chats"
  on public.chats for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "Users delete their chats"
  on public.chats for delete to authenticated
  using (user_id = (select auth.uid()));

-- Only the title may change from the app; mode, owner and jurisdiction are fixed.
create or replace function public.guard_chat_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.user_id is distinct from old.user_id
     or new.mode is distinct from old.mode
     or new.jurisdiction_id is distinct from old.jurisdiction_id then
    raise exception 'Only the title of a chat can be changed.' using errcode = 'OF422';
  end if;
  return new;
end;
$$;

create trigger chats_guard_update
  before update on public.chats
  for each row execute function public.guard_chat_update();

revoke all on public.chats from anon;

-- ---------------------------------------------------------------------------
-- chat_messages
-- ---------------------------------------------------------------------------

create table public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  chat_id    uuid not null references public.chats (id) on delete cascade,
  role       public.chat_role not null,
  content    text not null check (char_length(content) <= 20000),
  -- [{n, chunk_id, document_slug, label, source_name, licence}]
  citations  jsonb not null default '[]'::jsonb check (jsonb_typeof(citations) = 'array'),
  status     public.chat_message_status not null default 'ok',
  created_at timestamptz not null default now()
);
create index chat_messages_chat_idx on public.chat_messages (chat_id, created_at);

alter table public.chat_messages enable row level security;

create policy "Users read messages in their chats"
  on public.chat_messages for select to authenticated
  using (exists (select 1 from public.chats c where c.id = chat_messages.chat_id and c.user_id = (select auth.uid())));

-- No insert/update/delete policies: the server writes with the service role.
revoke all on public.chat_messages from anon;
revoke insert, update, delete on public.chat_messages from authenticated;

-- Touch the chat when a message is added, so the list sorts by activity.
create or replace function public.touch_chat()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.chats set updated_at = now() where id = new.chat_id;
  return new;
end;
$$;

create trigger chat_messages_touch
  after insert on public.chat_messages
  for each row execute function public.touch_chat();

revoke execute on function public.touch_chat() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- AI usage log and daily limit
-- ---------------------------------------------------------------------------
-- One row per question (and, in Phase H, per summary). Kept when a chat is deleted, so
-- deleting chats does not reset the daily limit. called_llm records whether Claude was called
-- (it is not when no passage is relevant). Written by the server only.

create table public.ai_usage (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references public.profiles (id) on delete cascade,
  kind          text not null check (kind in ('research', 'client_qa', 'summarise')),
  called_llm    boolean not null default false,
  input_tokens  int not null default 0,
  output_tokens int not null default 0,
  created_at    timestamptz not null default now()
);
create index ai_usage_user_day_idx on public.ai_usage (user_id, created_at desc);

alter table public.ai_usage enable row level security;
create policy "Users read their AI usage"
  on public.ai_usage for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.ai_usage from anon;
revoke insert, update, delete on public.ai_usage from authenticated;

create or replace function public.chat_usage_today()
returns int
language sql
stable
security invoker
set search_path = ''
as $$
  select count(*)::int
  from public.ai_usage u
  where u.user_id = (select auth.uid())
    and u.kind in ('research', 'client_qa')
    and u.created_at >= date_trunc('day', now() at time zone 'utc') at time zone 'utc';
$$;

revoke execute on function public.chat_usage_today() from public, anon;
grant execute on function public.chat_usage_today() to authenticated;
