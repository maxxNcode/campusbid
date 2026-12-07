-- The seed and the integration tests (service_role, server side only) need to
-- arrange auctions that have already ended, for example to show or test
-- accepting a winning bid. The bid-settings trigger now applies its time and
-- lock rules to members only; a bid listing's price still follows its
-- starting bid for everyone.

create or replace function public.check_listing_bid_settings()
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

  if current_user in ('service_role', 'postgres') then
    return new;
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
