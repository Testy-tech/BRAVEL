-- Phase E: messaging, in-app notifications, email preferences and the email log.
--
-- Messages: the two parties of a connection. The client can always read their own thread;
-- the lawyer can read it only while the client's contact consent stands (withdrawing consent
-- removes the lawyer's access to the history too). New messages need an active connection.
-- Notifications are written by triggers in this file, never by app code, so they cannot be
-- skipped; lawyer-facing payloads never contain a client's name before connection.

-- ---------------------------------------------------------------------------
-- 1. Messages
-- ---------------------------------------------------------------------------

create table public.messages (
  id              uuid primary key default gen_random_uuid(),
  connection_id   uuid not null references public.connections (id) on delete cascade,
  sender_id       uuid not null references public.profiles (id) on delete cascade,
  body            text not null default '' check (char_length(body) <= 4000),
  attachment_path text check (attachment_path is null or char_length(attachment_path) <= 300),
  attachment_name text check (attachment_name is null or char_length(attachment_name) <= 200),
  created_at      timestamptz not null default now(),
  read_at         timestamptz,
  check (char_length(btrim(body)) > 0 or attachment_path is not null)
);
create index messages_connection_idx on public.messages (connection_id, created_at);
create index messages_unread_idx on public.messages (connection_id) where read_at is null;

-- Can the caller read this connection's messages?
create or replace function public.can_read_connection(p_connection_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.connections c
    where c.id = p_connection_id
      and (
        c.client_id = (select auth.uid())
        or (c.lawyer_id = (select auth.uid()) and public.has_active_consent(c.request_id, c.lawyer_id, 'contact_details'))
      )
  );
$$;

-- Can the caller write to it (active connection and active consent)?
create or replace function public.can_write_connection(p_connection_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.connections c
    where c.id = p_connection_id
      and c.status = 'active'
      and (c.client_id = (select auth.uid()) or c.lawyer_id = (select auth.uid()))
      and public.has_active_consent(c.request_id, c.lawyer_id, 'contact_details')
  );
$$;

alter table public.messages enable row level security;

create policy "Parties read messages"
  on public.messages for select to authenticated
  using ((select public.can_read_connection(connection_id)));

create policy "Parties send messages on active connections"
  on public.messages for insert to authenticated
  with check (
    sender_id = (select auth.uid())
    and read_at is null
    and (select public.can_write_connection(connection_id))
    and (attachment_path is null or attachment_path like connection_id::text || '/%')
  );

revoke all on public.messages from anon;
revoke update, delete on public.messages from authenticated;
grant select, insert on public.messages to authenticated;

create or replace function public.mark_messages_read(p_connection_id uuid)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  if not public.can_read_connection(p_connection_id) then
    return 0;
  end if;
  update public.messages
     set read_at = now()
   where connection_id = p_connection_id
     and sender_id <> (select auth.uid())
     and read_at is null;
  get diagnostics n = row_count;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. Attachments bucket (private, {connection_id}/...)
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'message-attachments', 'message-attachments', false, 10485760,
  array['application/pdf', 'image/jpeg', 'image/png', 'image/webp',
        'application/vnd.openxmlformats-officedocument.wordprocessingml.document']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

create policy "Parties upload message attachments"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'message-attachments'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.can_write_connection(((storage.foldername(name))[1])::uuid)
  );

create policy "Parties read message attachments"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'message-attachments'
    and (storage.foldername(name))[1] ~ '^[0-9a-f-]{36}$'
    and public.can_read_connection(((storage.foldername(name))[1])::uuid)
  );

-- ---------------------------------------------------------------------------
-- 3. Notifications
-- ---------------------------------------------------------------------------

create table public.notifications (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  type       text not null check (char_length(type) <= 60),
  payload    jsonb not null default '{}'::jsonb,
  read_at    timestamptz,
  created_at timestamptz not null default now()
);
create index notifications_user_idx on public.notifications (user_id, created_at desc);
create index notifications_unread_idx on public.notifications (user_id) where read_at is null;

alter table public.notifications enable row level security;
create policy "Users read their notifications"
  on public.notifications for select to authenticated
  using (user_id = (select auth.uid()));
revoke all on public.notifications from anon;
revoke insert, update, delete on public.notifications from authenticated;
grant select on public.notifications to authenticated;

create or replace function public.mark_notifications_read(p_ids uuid[] default null)
returns int
language plpgsql
security definer
set search_path = ''
as $$
declare
  n int;
begin
  update public.notifications
     set read_at = now()
   where user_id = (select auth.uid())
     and read_at is null
     and (p_ids is null or id = any(p_ids));
  get diagnostics n = row_count;
  return n;
end;
$$;

-- Internal: create a notification. New-message notifications collapse into one unread row per
-- connection (the count goes up instead of adding rows).
create or replace function public._notify(p_user_id uuid, p_type text, p_payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing uuid;
begin
  if p_type = 'message.new' then
    select n.id into existing
    from public.notifications n
    where n.user_id = p_user_id and n.type = 'message.new' and n.read_at is null
      and n.payload ->> 'connection_id' = p_payload ->> 'connection_id'
    limit 1;
    if existing is not null then
      update public.notifications
         set payload = payload || jsonb_build_object('count', coalesce((payload ->> 'count')::int, 1) + 1),
             created_at = now()
       where id = existing;
      return;
    end if;
    p_payload := p_payload || jsonb_build_object('count', 1);
  end if;
  insert into public.notifications (user_id, type, payload) values (p_user_id, p_type, p_payload);
end;
$$;

-- Requests: new (lawyer), accepted/declined (client), expired (lawyer).
create or replace function public.notify_recipient_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.matter_requests;
  area text;
  lawyer_name text;
begin
  select * into r from public.matter_requests where id = new.request_id;
  select pa.name into area from public.practice_areas pa where pa.id = r.practice_area_id;
  select p.full_name into lawyer_name from public.profiles p where p.id = new.lawyer_id;

  if tg_op = 'INSERT' then
    perform public._notify(new.lawyer_id, 'request.new',
      jsonb_build_object('recipient_id', new.id, 'practice_area', area, 'urgency', r.urgency));
  elsif new.status is distinct from old.status then
    if new.status = 'accepted' then
      perform public._notify(r.client_id, 'request.accepted',
        jsonb_build_object('request_id', r.id, 'lawyer_name', lawyer_name, 'practice_area', area));
    elsif new.status = 'declined' then
      perform public._notify(r.client_id, 'request.declined',
        jsonb_build_object('request_id', r.id, 'lawyer_name', lawyer_name, 'practice_area', area));
    elsif new.status = 'expired' and old.status in ('sent', 'viewed') then
      perform public._notify(new.lawyer_id, 'request.expired',
        jsonb_build_object('recipient_id', new.id, 'practice_area', area));
    end if;
  end if;
  return new;
end;
$$;

create trigger request_recipients_notify
  after insert or update of status on public.request_recipients
  for each row execute function public.notify_recipient_change();

-- Connection confirmed (lawyer). The client's name is fine here: they just consented.
create or replace function public.notify_connection_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  client_name text;
begin
  select p.full_name into client_name from public.profiles p where p.id = new.client_id;
  perform public._notify(new.lawyer_id, 'connection.confirmed',
    jsonb_build_object('connection_id', new.id, 'client_name', client_name));
  return new;
end;
$$;

create trigger connections_notify
  after insert on public.connections
  for each row execute function public.notify_connection_created();

-- New message (the other party).
create or replace function public.notify_message_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  c public.connections;
  sender_name text;
begin
  select * into c from public.connections where id = new.connection_id;
  select p.full_name into sender_name from public.profiles p where p.id = new.sender_id;
  perform public._notify(
    case when new.sender_id = c.client_id then c.lawyer_id else c.client_id end,
    'message.new',
    jsonb_build_object('connection_id', c.id, 'sender_name', sender_name)
  );
  return new;
end;
$$;

create trigger messages_notify
  after insert on public.messages
  for each row execute function public.notify_message_created();

-- Verification decisions (lawyer).
create or replace function public.notify_verification_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.verification_status is distinct from old.verification_status
     and new.verification_status in ('verified', 'rejected', 'suspended') then
    perform public._notify(new.id, 'verification.' || new.verification_status::text,
      jsonb_build_object('reason', new.rejection_reason));
  end if;
  return new;
end;
$$;

create trigger lawyer_profiles_notify
  after update of verification_status on public.lawyer_profiles
  for each row execute function public.notify_verification_change();

-- ---------------------------------------------------------------------------
-- 4. Email preferences and log
-- ---------------------------------------------------------------------------

create table public.notification_preferences (
  user_id            uuid primary key references public.profiles (id) on delete cascade,
  email_requests     boolean not null default true,
  email_connections  boolean not null default true,
  email_verification boolean not null default true,
  email_messages     boolean not null default false,
  updated_at         timestamptz not null default now()
);

create trigger notification_preferences_updated_at
  before update on public.notification_preferences
  for each row execute function public.set_updated_at();

alter table public.notification_preferences enable row level security;
create policy "Users read their preferences"
  on public.notification_preferences for select to authenticated
  using (user_id = (select auth.uid()));
create policy "Users create their preferences"
  on public.notification_preferences for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "Users update their preferences"
  on public.notification_preferences for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));
revoke all on public.notification_preferences from anon;
revoke delete on public.notification_preferences from authenticated;
grant select, insert, update on public.notification_preferences to authenticated;

-- Server-side only (service role): which emails went out, for "send once" and throttling.
create table public.email_log (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  kind       text not null check (char_length(kind) <= 60),
  ref_id     text not null check (char_length(ref_id) <= 120),
  status     text not null check (status in ('sent', 'skipped', 'failed')),
  error      text check (error is null or char_length(error) <= 500),
  created_at timestamptz not null default now()
);
create index email_log_lookup_idx on public.email_log (user_id, kind, ref_id, created_at desc);

alter table public.email_log enable row level security;
-- No policies: only the service role (which bypasses RLS) reads or writes it.
revoke all on public.email_log from anon, authenticated;

-- ---------------------------------------------------------------------------
-- 5. Realtime and grants
-- ---------------------------------------------------------------------------

alter publication supabase_realtime add table public.messages, public.notifications;

revoke execute on function public.can_read_connection(uuid) from public, anon;
revoke execute on function public.can_write_connection(uuid) from public, anon;
revoke execute on function public.mark_messages_read(uuid) from public, anon;
revoke execute on function public.mark_notifications_read(uuid[]) from public, anon;
revoke execute on function public._notify(uuid, text, jsonb) from public, anon, authenticated;
revoke execute on function public.notify_recipient_change() from public, anon, authenticated;
revoke execute on function public.notify_connection_created() from public, anon, authenticated;
revoke execute on function public.notify_message_created() from public, anon, authenticated;
revoke execute on function public.notify_verification_change() from public, anon, authenticated;

grant execute on function public.can_read_connection(uuid) to authenticated, service_role;
grant execute on function public.can_write_connection(uuid) to authenticated, service_role;
grant execute on function public.mark_messages_read(uuid) to authenticated;
grant execute on function public.mark_notifications_read(uuid[]) to authenticated;
