-- A rejected applicant can correct their details and go back to pending. The
-- only move allowed is rejected -> pending on the caller's own row; reviewer,
-- review time and the old reason are cleared, so an admin reviews afresh.
create function public.reapply_account(
  new_full_name text,
  new_program text,
  new_year_level smallint
)
returns public.profiles
language plpgsql
security definer
set search_path = ''
as $$
declare
  target public.profiles;
begin
  if auth.uid() is null then
    raise exception 'Sign in to reapply' using errcode = '42501';
  end if;

  select * into target from public.profiles where id = auth.uid() for update;

  if not found then
    raise exception 'Account not found' using errcode = 'P0002';
  end if;

  if target.approval_status <> 'rejected' then
    raise exception 'Only a rejected account can reapply' using errcode = '55000';
  end if;

  update public.profiles
  set full_name = trim(coalesce(new_full_name, '')),
      program = trim(coalesce(new_program, '')),
      year_level = new_year_level,
      approval_status = 'pending',
      reviewed_by = null,
      reviewed_at = null,
      rejection_reason = null
  where id = auth.uid()
  returning * into target;

  return target;
end;
$$;

revoke execute on function public.reapply_account(text, text, smallint) from public, anon;
grant execute on function public.reapply_account(text, text, smallint) to authenticated;
