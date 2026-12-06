-- A buyer may send a new request for the same listing after their earlier one
-- was declined or cancelled, but may hold only one open (pending or accepted)
-- request per listing at a time. Old requests stay as history.

alter table public.purchase_requests
  drop constraint purchase_requests_one_per_buyer;

create unique index purchase_requests_one_open_per_buyer_idx
  on public.purchase_requests (listing_id, buyer_id)
  where status in ('pending', 'accepted');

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

  -- The meetup is checked as Manila time: in the future, within 30 days, and
  -- between 7:00 and 20:00 local time.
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
