-- Allow parents to submit excused/sick notice for their own enrolled Rider
create or replace function public.submit_parent_absence(
  p_community_id uuid,
  p_class_id uuid,
  p_student_id uuid,
  p_session_date date,
  p_status public.attendance_status
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_session_id uuid;
begin
  if p_status not in ('excused'::public.attendance_status, 'sick'::public.attendance_status) then
    raise exception using errcode = '22023', message = 'Orang tua hanya dapat mengajukan status Izin atau Sakit.';
  end if;

  if not private.community_writable(p_community_id) then
    raise exception using errcode = '42501', message = 'Komunitas sedang dalam mode baca saja.';
  end if;

  if not exists (
    select 1
    from public.students s
    join public.enrollments e on e.student_id = s.id and e.class_id = p_class_id
    where s.id = p_student_id
      and s.community_id = p_community_id
      and s.parent_user_id = (select auth.uid())
      and s.is_active = true
  ) then
    raise exception using errcode = '42501', message = 'Rider tidak terdaftar pada kelas ini atau bukan anak Anda.';
  end if;

  insert into public.sessions (community_id, class_id, session_date)
  values (p_community_id, p_class_id, p_session_date)
  on conflict (class_id, session_date) do update
    set community_id = excluded.community_id
  returning id into v_session_id;

  insert into public.attendances (community_id, session_id, student_id, status)
  values (p_community_id, v_session_id, p_student_id, p_status)
  on conflict (session_id, student_id) do update
    set status = excluded.status;
end;
$$;

revoke all on function public.submit_parent_absence(uuid, uuid, uuid, date, public.attendance_status) from public, anon;
grant execute on function public.submit_parent_absence(uuid, uuid, uuid, date, public.attendance_status) to authenticated;
