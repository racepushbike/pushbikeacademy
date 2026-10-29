-- Link an existing Supabase account to a community without exposing auth.users.
create or replace function public.link_community_member(
  p_community_id uuid,
  p_email text,
  p_role public.member_role
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid;
begin
  if p_role not in ('coach'::public.member_role, 'parent'::public.member_role) then
    raise exception using errcode = '42501', message = 'Only coach and parent roles can be linked.';
  end if;

  if not private.is_platform_admin()
    and (not private.has_role(p_community_id, 'admin') or not private.community_writable(p_community_id)) then
    raise exception using errcode = '42501', message = 'Only a community admin can link a member.';
  end if;

  if p_email is null or pg_catalog.btrim(p_email) = '' then
    raise exception using errcode = '22023', message = 'Email is required.';
  end if;

  select u.id into v_user_id
  from auth.users as u
  where pg_catalog.lower(u.email) = pg_catalog.lower(pg_catalog.btrim(p_email))
  limit 1;

  if v_user_id is null then
    raise exception using errcode = 'P0002', message = 'Account not found. Ask the user to register first.';
  end if;

  insert into public.memberships (community_id, user_id, role)
  values (p_community_id, v_user_id, p_role)
  on conflict (community_id, user_id, role) do nothing;

  return v_user_id;
end;
$$;

revoke all on function public.link_community_member(uuid, text, public.member_role) from public, anon;
grant execute on function public.link_community_member(uuid, text, public.member_role) to authenticated;

create or replace function private.enforce_student_parent_membership()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.parent_user_id is not null and not exists (
    select 1
    from public.memberships as m
    where m.community_id = new.community_id
      and m.user_id = new.parent_user_id
      and m.role = 'parent'::public.member_role
  ) then
    raise exception using errcode = '23514', message = 'Student parent must be a parent member of the same community.';
  end if;

  return new;
end;
$$;

revoke all on function private.enforce_student_parent_membership() from public, anon, authenticated;

create trigger enforce_student_parent_membership
  before insert or update of parent_user_id, community_id on public.students
  for each row execute function private.enforce_student_parent_membership();
