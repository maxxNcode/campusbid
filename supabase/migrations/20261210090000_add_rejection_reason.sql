-- An admin who rejects an applicant must give a reason. It is stored on the
-- profile, so only the applicant (own row) and admins can read it, through the
-- existing profiles select policy. Approving clears it.
alter table public.profiles
  add column rejection_reason text
    check (rejection_reason is null or char_length(trim(rejection_reason)) between 3 and 500),
  add constraint profiles_reason_only_when_rejected
    check (approval_status = 'rejected' or rejection_reason is null);

-- The reason is set only by review_account(), never by a direct update.
create or replace function public.protect_profile_review_fields()
returns trigger
language plpgsql
as $$
begin
  if current_user in ('anon', 'authenticated') and (
    new.id is distinct from old.id
    or new.is_admin is distinct from old.is_admin
    or new.approval_status is distinct from old.approval_status
    or new.reviewed_by is distinct from old.reviewed_by
    or new.reviewed_at is distinct from old.reviewed_at
    or new.created_at is distinct from old.created_at
    or new.rejection_reason is distinct from old.rejection_reason
  ) then
    raise exception 'Approval and admin fields can only be changed by an admin review'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop function public.review_account(uuid, public.approval_status);

-- Admin decision on a pending account. A rejection needs a reason of 3 to 500
-- characters; an approval ignores any reason given.
create function public.review_account(
  target_profile_id uuid,
  decision public.approval_status,
  reason text default null
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.profiles;
  clean_reason text := nullif(trim(coalesce(reason, '')), '');
begin
  if not public.current_user_is_admin() then
    raise exception 'Only an approved admin can review accounts' using errcode = '42501';
  end if;

  if decision not in ('approved', 'rejected') then
    raise exception 'Decision must be approved or rejected' using errcode = '22023';
  end if;

  if decision = 'rejected' and (clean_reason is null or char_length(clean_reason) not between 3 and 500) then
    raise exception 'A rejection needs a reason of 3 to 500 characters' using errcode = '22023';
  end if;

  if target_profile_id = auth.uid() then
    raise exception 'Admins cannot review their own account' using errcode = '42501';
  end if;

  -- Lock the row so two admins clicking at once cannot both review it.
  select * into target from public.profiles where id = target_profile_id for update;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;

  if target.approval_status <> 'pending' then
    raise exception 'This account has already been reviewed' using errcode = '55000';
  end if;

  update public.profiles
  set approval_status = decision,
      reviewed_by = auth.uid(),
      reviewed_at = now(),
      rejection_reason = case when decision = 'rejected' then clean_reason end
  where id = target_profile_id
  returning * into target;

  return target;
end;
$$;

revoke execute on function public.review_account(uuid, public.approval_status, text) from public, anon;
grant execute on function public.review_account(uuid, public.approval_status, text) to authenticated;
