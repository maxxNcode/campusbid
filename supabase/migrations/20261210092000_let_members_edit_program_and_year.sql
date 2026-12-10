-- Profile edits go through functions only. Direct updates of profiles by
-- signed-in users are no longer allowed at all.
--
-- An approved member may change their program and year level (students shift
-- programs and move up a year). The full name stays locked: it is what an admin
-- matched against the student in person at approval. A wrong name is fixed by
-- an admin, or, before approval, by reapplying after a rejection.
revoke update on public.profiles from authenticated;
drop policy "Users can update their own profile details" on public.profiles;

create function public.update_my_profile(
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
  if not public.current_user_is_approved() then
    raise exception 'Only an approved member can edit their profile' using errcode = '42501';
  end if;

  update public.profiles
  set program = trim(coalesce(new_program, '')),
      year_level = new_year_level
  where id = auth.uid()
  returning * into target;

  return target;
end;
$$;

revoke execute on function public.update_my_profile(text, smallint) from public, anon;
grant execute on function public.update_my_profile(text, smallint) to authenticated;
