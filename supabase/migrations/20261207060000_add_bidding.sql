-- Bidding (scope change of 2026-12-07: auctions are in this release).
--
-- A listing is sold either at a fixed price (as before) or by bidding. A bid
-- listing has a starting bid, a minimum increment and an end time. Members bid
-- through place_bid() only; nobody writes to bids directly. The current high
-- bid, its bidder and the bid count are kept on the listing by place_bid(), so
-- browse cards need no extra query. After the end time the seller accepts the
-- winning bid with accept_winning_bid(), which creates an accepted purchase
-- request for the high bidder at the bid amount; from there the usual meetup,
-- handover and Sold flow applies.

create type public.sale_mode as enum ('fixed', 'bid');

alter table public.listings
  add column sale_mode public.sale_mode not null default 'fixed',
  add column starting_bid numeric(10, 2) check (starting_bid > 0),
  add column min_increment numeric(10, 2) not null default 10 check (min_increment > 0),
  add column bid_ends_at timestamptz,
  add column current_bid numeric(10, 2),
  add column bid_count integer not null default 0 check (bid_count >= 0),
  add column high_bidder_id uuid references public.profiles (id) on delete restrict,
  add constraint listings_bid_fields check (
    sale_mode = 'fixed' or (starting_bid is not null and bid_ends_at is not null)
  );

create index listings_sale_mode_idx on public.listings (sale_mode, status);

create table public.bids (
  id bigint generated always as identity primary key,
  listing_id bigint not null references public.listings (id) on delete restrict,
  bidder_id uuid not null references public.profiles (id) on delete restrict,
  amount numeric(10, 2) not null check (amount > 0),
  created_at timestamptz not null default now()
);

create index bids_listing_idx on public.bids (listing_id, amount desc, created_at);
create index bids_bidder_idx on public.bids (bidder_id, created_at desc);

alter table public.bids enable row level security;

-- Approved members see the bids on any listing they can see. The listings
-- subquery runs under the listings policies, so hidden listings hide their bids.
create policy "Approved members can read bids on listings they can see"
on public.bids for select to authenticated
using (
  (select public.current_user_is_approved())
  and exists (select 1 from public.listings l where l.id = bids.listing_id)
);

grant select on public.bids to authenticated;
grant select, insert, update, delete on public.bids to service_role;
grant usage, select on sequence public.bids_id_seq to service_role;

-- Sellers choose the sale mode and bid settings when they create or edit.
-- current_bid, bid_count and high_bidder_id are not granted.
grant insert (sale_mode, starting_bid, min_increment, bid_ends_at) on public.listings to authenticated;
grant update (sale_mode, starting_bid, min_increment, bid_ends_at) on public.listings to authenticated;

-- Rules for the bid settings on create and edit:
--  * a bid listing's price is its starting bid (so price stays meaningful);
--  * a new or changed end time must be in the future and within 30 days;
--  * once a listing has bids its sale mode and bid settings are locked;
--  * a listing with open requests cannot switch to bidding.
-- place_bid() updates only current_bid, bid_count and high_bidder_id, which
-- this trigger leaves alone.
create function public.check_listing_bid_settings()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.sale_mode = 'bid' then
    if new.starting_bid is null or new.bid_ends_at is null then
      raise exception 'A bidding listing needs a starting bid and an end time.' using errcode = 'P0001';
    end if;
    new.price := new.starting_bid;
  end if;

  if tg_op = 'UPDATE' and old.bid_count > 0 and (
    new.sale_mode is distinct from old.sale_mode
    or new.starting_bid is distinct from old.starting_bid
    or new.min_increment is distinct from old.min_increment
    or new.bid_ends_at is distinct from old.bid_ends_at
  ) then
    raise exception 'This listing already has bids, so its bidding settings cannot change.' using errcode = 'P0001';
  end if;

  if new.sale_mode = 'bid' and (tg_op = 'INSERT' or new.bid_ends_at is distinct from old.bid_ends_at
      or old.sale_mode <> 'bid') then
    if new.bid_ends_at <= now() + interval '10 minutes' then
      raise exception 'Bidding must end at least 10 minutes from now.' using errcode = 'P0001';
    end if;
    if new.bid_ends_at > now() + interval '30 days' then
      raise exception 'Bidding can run for at most 30 days.' using errcode = 'P0001';
    end if;
  end if;

  if tg_op = 'UPDATE' and new.sale_mode = 'bid' and old.sale_mode = 'fixed' and exists (
    select 1 from public.purchase_requests
    where listing_id = new.id and status in ('pending', 'accepted')
  ) then
    raise exception 'This listing has open requests. Answer them before switching to bidding.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

create trigger listings_check_bid_settings
before insert or update of sale_mode, starting_bid, min_increment, bid_ends_at, price on public.listings
for each row execute function public.check_listing_bid_settings();

-- Placing a bid. The listing row is locked, so two bids at the same moment
-- queue: the second one is checked against the first one's amount.
create function public.place_bid(target_listing_id bigint, bid_amount numeric)
returns public.bids
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.listings;
  minimum numeric(10, 2);
  created public.bids;
begin
  if not public.current_user_is_approved() then
    raise exception 'Only approved members can bid.' using errcode = '42501';
  end if;

  select * into target from public.listings where id = target_listing_id for update;
  if not found then
    raise exception 'This listing was not found.' using errcode = 'P0002';
  end if;
  if target.seller_id = auth.uid() then
    raise exception 'You cannot bid on your own item.' using errcode = 'P0001';
  end if;
  if target.sale_mode <> 'bid' then
    raise exception 'This item is sold at a fixed price. Send a request instead.' using errcode = 'P0001';
  end if;
  if target.status <> 'active' then
    raise exception 'This item is no longer open for bids.' using errcode = 'P0001';
  end if;
  if now() >= target.bid_ends_at then
    raise exception 'Bidding on this item has ended.' using errcode = 'P0001';
  end if;
  if bid_amount is null or bid_amount <> round(bid_amount, 2) then
    raise exception 'Enter an amount in pesos with at most two decimals.' using errcode = 'P0001';
  end if;
  if bid_amount > 99999999.99 then
    raise exception 'That amount is too large.' using errcode = 'P0001';
  end if;
  if target.high_bidder_id = auth.uid() then
    raise exception 'You already have the highest bid.' using errcode = 'P0001';
  end if;

  if target.bid_count = 0 then
    minimum := target.starting_bid;
  else
    minimum := target.current_bid + target.min_increment;
  end if;
  if bid_amount < minimum then
    raise exception 'Your bid must be at least ₱%.', to_char(minimum, 'FM999,999,990.00') using errcode = 'P0001';
  end if;

  insert into public.bids (listing_id, bidder_id, amount)
  values (target.id, auth.uid(), bid_amount)
  returning * into created;

  update public.listings
  set current_bid = bid_amount, bid_count = bid_count + 1, high_bidder_id = auth.uid()
  where id = target.id;

  return created;
end;
$$;

revoke execute on function public.place_bid(bigint, numeric) from public, anon;
grant execute on function public.place_bid(bigint, numeric) to authenticated, service_role;

-- Closing an auction: after the end time the seller accepts the high bid and
-- sets the meetup. This creates an accepted request for the high bidder at the
-- bid amount and reserves the listing, the same state accept_purchase_request()
-- leaves, so the existing handover and Sold steps apply.
create function public.accept_winning_bid(target_listing_id bigint, place text, meetup_time timestamptz)
returns public.purchase_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.listings;
  clean_place text := trim(coalesce(place, ''));
  local_time time;
  created public.purchase_requests;
begin
  if not public.current_user_is_approved() then
    raise exception 'Only approved members can accept bids.' using errcode = '42501';
  end if;

  select * into target from public.listings where id = target_listing_id for update;
  if not found or target.seller_id is distinct from auth.uid() then
    raise exception 'Listing not found, or it is not yours.' using errcode = '42501';
  end if;
  if target.sale_mode <> 'bid' then
    raise exception 'This listing is not a bidding listing.' using errcode = 'P0001';
  end if;
  if target.status <> 'active' then
    raise exception 'This listing is no longer active. It is now %.', target.status using errcode = 'P0001';
  end if;
  if now() < target.bid_ends_at then
    raise exception 'Bidding is still open. You can accept the winning bid after it ends.' using errcode = 'P0001';
  end if;
  if target.bid_count = 0 or target.high_bidder_id is null then
    raise exception 'Nobody bid on this item. Relist it with a new end time or switch it to a fixed price.' using errcode = 'P0001';
  end if;

  if not exists (select 1 from public.meetup_places where name = clean_place and is_active) then
    raise exception 'Choose one of the listed meetup places.' using errcode = 'P0001';
  end if;
  if meetup_time is null or meetup_time <= now() then
    raise exception 'The meetup time must be in the future.' using errcode = 'P0001';
  end if;
  if meetup_time > now() + interval '30 days' then
    raise exception 'Choose a meetup within the next 30 days.' using errcode = 'P0001';
  end if;
  local_time := (meetup_time at time zone 'Asia/Manila')::time;
  if local_time < time '07:00' or local_time > time '20:00' then
    raise exception 'Choose a meetup time between 7:00 AM and 8:00 PM (Manila time).' using errcode = 'P0001';
  end if;

  -- Any request still pending from before the switch to bidding is closed.
  update public.purchase_requests
  set status = 'declined', closed_at = now(),
      closed_reason = 'The item is no longer available: the seller accepted the winning bid.'
  where listing_id = target.id and status = 'pending';

  insert into public.purchase_requests
    (listing_id, buyer_id, note, meetup_place, meetup_at, price_seen, status, accepted_at)
  values
    (target.id, target.high_bidder_id, 'Winning bid', clean_place, meetup_time, target.current_bid, 'accepted', now())
  returning * into created;

  update public.listings set status = 'reserved' where id = target.id;

  return created;
end;
$$;

revoke execute on function public.accept_winning_bid(bigint, text, timestamptz) from public, anon;
grant execute on function public.accept_winning_bid(bigint, text, timestamptz) to authenticated, service_role;

-- Fixed-price requests are not for bid listings: send_purchase_request() now
-- refuses them. The rest of the function is unchanged.
create or replace function public.send_purchase_request(
  target_listing_id bigint,
  request_note text,
  place text,
  meetup_time timestamptz
)
returns public.purchase_requests
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.listings;
  clean_note text := nullif(trim(coalesce(request_note, '')), '');
  clean_place text := trim(coalesce(place, ''));
  local_time time;
  created public.purchase_requests;
begin
  if not public.current_user_is_approved() then
    raise exception 'Only approved members can send requests.'
      using errcode = '42501';
  end if;

  select * into target
  from public.listings
  where id = target_listing_id
  for update;

  if not found then
    raise exception 'This listing was not found.' using errcode = 'P0002';
  end if;
  if target.seller_id = auth.uid() then
    raise exception 'You cannot request your own item.' using errcode = 'P0001';
  end if;
  if target.status <> 'active' then
    raise exception 'This item is no longer available for requests.' using errcode = 'P0001';
  end if;
  if target.sale_mode = 'bid' then
    raise exception 'This item is sold by bidding. Place a bid instead.' using errcode = 'P0001';
  end if;

  if exists (
    select 1 from public.purchase_requests
    where listing_id = target.id
      and buyer_id = auth.uid()
      and status in ('pending', 'accepted')
  ) then
    raise exception 'You already have an open request for this item. You can send a new one only after it is declined or cancelled.'
      using errcode = 'P0001';
  end if;

  if clean_note is not null and char_length(clean_note) > 500 then
    raise exception 'Keep the note under 500 characters.' using errcode = 'P0001';
  end if;
  if not exists (
    select 1 from public.meetup_places where name = clean_place and is_active
  ) then
    raise exception 'Choose one of the listed meetup places.' using errcode = 'P0001';
  end if;

  if meetup_time is null or meetup_time <= now() then
    raise exception 'The meetup time must be in the future.' using errcode = 'P0001';
  end if;
  if meetup_time > now() + interval '30 days' then
    raise exception 'Choose a meetup within the next 30 days.' using errcode = 'P0001';
  end if;
  local_time := (meetup_time at time zone 'Asia/Manila')::time;
  if local_time < time '07:00' or local_time > time '20:00' then
    raise exception 'Choose a meetup time between 7:00 AM and 8:00 PM (Manila time).'
      using errcode = 'P0001';
  end if;

  insert into public.purchase_requests (listing_id, buyer_id, note, meetup_place, meetup_at, price_seen)
  values (target.id, auth.uid(), clean_note, clean_place, meetup_time, target.price)
  returning * into created;

  return created;
end;
$$;

revoke execute on function public.send_purchase_request(bigint, text, text, timestamptz) from public, anon;
grant execute on function public.send_purchase_request(bigint, text, text, timestamptz) to authenticated;
