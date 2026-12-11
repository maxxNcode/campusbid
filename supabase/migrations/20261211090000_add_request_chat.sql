-- Buyer-seller chat (scope change of 2026-12-11).
--
-- A chat belongs to a purchase request. It opens when the seller accepts the
-- request: a fixed-price request accepted with accept_purchase_request(), or
-- the request accept_winning_bid() creates for the high bidder (it is created
-- already accepted, so the one rule covers both). Sending is allowed only
-- while the request is accepted. After it is completed, cancelled or declined
-- the history stays readable to both sides but nobody can send.
--
-- Clients only read. Messages are written by send_message() and marked read by
-- mark_messages_read(); there is no insert, update or delete grant.

create table public.messages (
  id bigint generated always as identity primary key,
  request_id bigint not null references public.purchase_requests (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete restrict,
  body text not null constraint messages_body_check
    check (char_length(body) between 1 and 1000 and body !~ '^[[:space:]]' and body !~ '[[:space:]]$'),
  created_at timestamptz not null default now(),
  read_at timestamptz
);

create index messages_request_idx on public.messages (request_id, created_at, id);
create index messages_sender_recent_idx on public.messages (sender_id, created_at desc);
create index messages_unread_idx on public.messages (request_id) where read_at is null;

-- True when the signed-in member is approved and is the request's buyer or
-- the seller of its listing.
create function public.is_request_party(target_request_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select public.current_user_is_approved() and exists (
    select 1
    from public.purchase_requests r
    join public.listings l on l.id = r.listing_id
    where r.id = target_request_id
      and (r.buyer_id = auth.uid() or l.seller_id = auth.uid())
  );
$$;

revoke execute on function public.is_request_party(bigint) from public, anon;
grant execute on function public.is_request_party(bigint) to authenticated, service_role;

alter table public.messages enable row level security;

create policy "The buyer and seller can read their request's messages"
on public.messages for select to authenticated
using ((select public.is_request_party(messages.request_id)));

grant select on public.messages to authenticated;
grant select, insert, update, delete on public.messages to service_role;
grant usage, select on sequence public.messages_id_seq to service_role;

create function public.send_message(target_request_id bigint, message_body text)
returns public.messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.purchase_requests;
  -- Leading and trailing spaces, tabs and newlines are dropped.
  clean_body text := regexp_replace(coalesce(message_body, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  recent integer;
  created public.messages;
begin
  if not public.current_user_is_approved() then
    raise exception 'Only approved members can send messages.' using errcode = '42501';
  end if;

  select * into target from public.purchase_requests where id = target_request_id;
  if not found or not public.is_request_party(target.id) then
    raise exception 'This chat was not found, or it is not yours.' using errcode = '42501';
  end if;
  if target.status <> 'accepted' then
    if target.status = 'pending' then
      raise exception 'The chat opens when the seller accepts the request.' using errcode = 'P0001';
    end if;
    raise exception 'This request is %, so the chat is read-only now.', target.status using errcode = 'P0001';
  end if;

  if clean_body = '' then
    raise exception 'Write a message first.' using errcode = 'P0001';
  end if;
  if char_length(clean_body) > 1000 then
    raise exception 'Keep a message under 1000 characters.' using errcode = 'P0001';
  end if;

  -- At most 20 messages a minute per member. The lock makes two sends from
  -- the same member at the same moment count one after the other.
  perform pg_advisory_xact_lock(hashtextextended('send_message:' || auth.uid()::text, 0));
  select count(*) into recent
  from public.messages
  where sender_id = auth.uid() and created_at > now() - interval '1 minute';
  if recent >= 20 then
    raise exception 'You are sending messages too fast. Wait a minute and try again.' using errcode = 'P0001';
  end if;

  insert into public.messages (request_id, sender_id, body)
  values (target.id, auth.uid(), clean_body)
  returning * into created;

  return created;
end;
$$;

revoke execute on function public.send_message(bigint, text) from public, anon;
grant execute on function public.send_message(bigint, text) to authenticated;

-- Marks the other side's unread messages in one chat as read. Your own
-- messages are never touched. Returns how many were marked.
create function public.mark_messages_read(target_request_id bigint)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  marked integer;
begin
  if not public.is_request_party(target_request_id) then
    raise exception 'This chat was not found, or it is not yours.' using errcode = '42501';
  end if;
  update public.messages
  set read_at = now()
  where request_id = target_request_id and sender_id <> auth.uid() and read_at is null;
  get diagnostics marked = row_count;
  return marked;
end;
$$;

revoke execute on function public.mark_messages_read(bigint) from public, anon;
grant execute on function public.mark_messages_read(bigint) to authenticated;

-- Unread messages addressed to the signed-in member, per request, and
-- whether the member is the buyer on that request (for the nav badges).
create function public.unread_message_counts()
returns table (request_id bigint, unread integer, as_buyer boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select m.request_id, count(*)::integer, bool_or(r.buyer_id = auth.uid())
  from public.messages m
  join public.purchase_requests r on r.id = m.request_id
  join public.listings l on l.id = r.listing_id
  where public.current_user_is_approved()
    and m.read_at is null
    and m.sender_id <> auth.uid()
    and (r.buyer_id = auth.uid() or l.seller_id = auth.uid())
  group by m.request_id;
$$;

revoke execute on function public.unread_message_counts() from public, anon;
grant execute on function public.unread_message_counts() to authenticated;

-- New messages reach the open chat live. Realtime applies the select policy,
-- so each member only receives their own chats. (The offline SQL checks have
-- no Realtime publication, so this step is skipped there.)
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
