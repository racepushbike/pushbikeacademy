-- Security helpers, tenant checks, and role-based access policies.

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create or replace function private.is_platform_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.platform_admins pa
    where pa.user_id = (select auth.uid())
  );
$$;

create or replace function private.is_member(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.community_id = p_community_id
      and m.user_id = (select auth.uid())
  );
$$;

create or replace function private.has_role(p_community_id uuid, p_role text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.memberships m
    where m.community_id = p_community_id
      and m.user_id = (select auth.uid())
      and m.role::text = p_role
  );
$$;

create or replace function private.community_readable(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_platform_admin()
    or exists (
      select 1
      from public.communities c
      where c.id = p_community_id
        and c.status <> 'suspended'::public.community_status
        and private.is_member(c.id)
    );
$$;

create or replace function private.community_writable(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_platform_admin()
    or exists (
      select 1
      from public.communities c
      where c.id = p_community_id
        and (
          c.status = 'active'::public.community_status
          or (
            c.status = 'trial'::public.community_status
            and c.trial_ends_at > pg_catalog.now()
          )
        )
        and private.is_member(c.id)
    );
$$;

create or replace function private.is_parent_of(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.students s
    where s.id = p_student_id
      and s.parent_user_id = (select auth.uid())
  );
$$;

create or replace function private.coaches_student(p_student_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.enrollments e
    join public.classes c on c.id = e.class_id
      and c.community_id = e.community_id
    where e.student_id = p_student_id
      and e.community_id = c.community_id
      and c.coach_user_id = (select auth.uid())
  );
$$;

create or replace function private.shares_readable_community_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select private.is_platform_admin()
    or exists (
      select 1
      from public.memberships mine
      join public.memberships theirs
        on theirs.community_id = mine.community_id
      join public.communities c on c.id = mine.community_id
      where mine.user_id = (select auth.uid())
        and theirs.user_id = p_user_id
        and c.status <> 'suspended'::public.community_status
    );
$$;

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function public.create_community(p_name text, p_slug text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  v_name text := pg_catalog.btrim(p_name);
  v_slug text := pg_catalog.lower(pg_catalog.btrim(p_slug));
  v_community_id uuid;
begin
  if v_user_id is null then
    raise exception using errcode = '42501', message = 'Sign in before creating a community.';
  end if;

  if v_name is null or pg_catalog.char_length(v_name) not between 1 and 100 then
    raise exception using errcode = '22023', message = 'Community name must be 1 to 100 characters.';
  end if;

  if v_slug is null
    or pg_catalog.char_length(v_slug) not between 3 and 50
    or v_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
  then
    raise exception using errcode = '22023', message = 'Community URL must use 3 to 50 lowercase letters, numbers, or hyphens.';
  end if;

  insert into public.profiles (id)
  values (v_user_id)
  on conflict (id) do nothing;

  insert into public.communities (name, slug)
  values (v_name, v_slug)
  returning id into v_community_id;

  insert into public.memberships (community_id, user_id, role)
  values (v_community_id, v_user_id, 'admin'::public.member_role);

  return v_community_id;
end;
$$;

create or replace function private.enforce_tenant_consistency()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_parent_community_id uuid;
  v_related_community_id uuid;
  v_class_id uuid;
begin
  if tg_op = 'UPDATE' and new.community_id is distinct from old.community_id then
    raise exception using errcode = '23514', message = 'A row cannot be moved to another community.';
  end if;

  if tg_table_name = 'skills' then
    select l.community_id into v_parent_community_id
    from public.levels l where l.id = new.level_id;
    if not found or v_parent_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Skill and level must belong to the same community.';
    end if;
  elsif tg_table_name = 'indicators' then
    select s.community_id into v_parent_community_id
    from public.skills s where s.id = new.skill_id;
    if not found or v_parent_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Indicator and skill must belong to the same community.';
    end if;
  elsif tg_table_name = 'students' then
    if new.current_level_id is not null then
      select l.community_id into v_parent_community_id
      from public.levels l where l.id = new.current_level_id;
      if not found or v_parent_community_id is distinct from new.community_id then
        raise exception using errcode = '23514', message = 'Student and level must belong to the same community.';
      end if;
    end if;
  elsif tg_table_name = 'classes' then
    if new.coach_user_id is not null and not exists (
      select 1 from public.memberships m
      where m.user_id = new.coach_user_id
        and m.community_id = new.community_id
        and m.role = 'coach'::public.member_role
    ) then
      raise exception using errcode = '23514', message = 'Class coach must be a coach in the same community.';
    end if;
  elsif tg_table_name = 'enrollments' then
    select s.community_id into v_parent_community_id
    from public.students s where s.id = new.student_id;
    select c.community_id into v_related_community_id
    from public.classes c where c.id = new.class_id;
    if not found or v_parent_community_id is distinct from new.community_id
      or v_related_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Enrollment, student, and class must belong to the same community.';
    end if;
  elsif tg_table_name = 'sessions' then
    select c.community_id into v_parent_community_id
    from public.classes c where c.id = new.class_id;
    if not found or v_parent_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Session and class must belong to the same community.';
    end if;
  elsif tg_table_name = 'attendances' then
    select se.community_id, se.class_id into v_parent_community_id, v_class_id
    from public.sessions se where se.id = new.session_id;
    select s.community_id into v_related_community_id
    from public.students s where s.id = new.student_id;
    if not found or v_parent_community_id is distinct from new.community_id
      or v_related_community_id is distinct from new.community_id
      or not exists (
        select 1 from public.enrollments e
        where e.community_id = new.community_id
          and e.class_id = v_class_id
          and e.student_id = new.student_id
      ) then
      raise exception using errcode = '23514', message = 'Attendance must match an enrolled student and session in the same community.';
    end if;
  elsif tg_table_name = 'invoices' then
    select s.community_id into v_parent_community_id
    from public.students s where s.id = new.student_id;
    if not found or v_parent_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Invoice and student must belong to the same community.';
    end if;
  elsif tg_table_name = 'assessment_results' then
    select s.community_id into v_parent_community_id
    from public.students s where s.id = new.student_id;
    select i.community_id into v_related_community_id
    from public.indicators i where i.id = new.indicator_id;
    if not found or v_parent_community_id is distinct from new.community_id
      or v_related_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Assessment and its student and indicator must belong to the same community.';
    end if;
  elsif tg_table_name = 'coach_notes' then
    select s.community_id into v_parent_community_id
    from public.students s where s.id = new.student_id;
    if not found or v_parent_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Coach note and student must belong to the same community.';
    end if;
    if new.session_id is not null and not exists (
      select 1 from public.sessions se
      join public.enrollments e on e.class_id = se.class_id
        and e.student_id = new.student_id
        and e.community_id = se.community_id
      where se.id = new.session_id
        and se.community_id = new.community_id
    ) then
      raise exception using errcode = '23514', message = 'Coach note session must include the student in the same community.';
    end if;
  elsif tg_table_name = 'exercises' then
    if new.indicator_id is not null then
      select i.community_id into v_parent_community_id
      from public.indicators i where i.id = new.indicator_id;
      if not found or v_parent_community_id is distinct from new.community_id then
        raise exception using errcode = '23514', message = 'Exercise and indicator must belong to the same community.';
      end if;
    end if;
  elsif tg_table_name = 'exercise_recommendations' then
    select s.community_id into v_parent_community_id
    from public.students s where s.id = new.student_id;
    if not found or v_parent_community_id is distinct from new.community_id then
      raise exception using errcode = '23514', message = 'Recommendation and student must belong to the same community.';
    end if;
    if new.exercise_id is not null and not exists (
      select 1 from public.exercises e
      where e.id = new.exercise_id
        and (e.community_id is null or e.community_id = new.community_id)
    ) then
      raise exception using errcode = '23514', message = 'Recommendation exercise must be a template or belong to the same community.';
    end if;
  end if;

  return new;
end;
$$;

create or replace function private.prevent_level_community_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.community_id is distinct from old.community_id then
    raise exception using errcode = '23514', message = 'A level cannot be moved to another community.';
  end if;
  return new;
end;
$$;

create trigger levels_tenant_check before update on public.levels
  for each row execute function private.prevent_level_community_change();

create trigger skills_tenant_check before insert or update on public.skills
  for each row execute function private.enforce_tenant_consistency();
create trigger indicators_tenant_check before insert or update on public.indicators
  for each row execute function private.enforce_tenant_consistency();
create trigger students_tenant_check before insert or update on public.students
  for each row execute function private.enforce_tenant_consistency();
create trigger classes_tenant_check before insert or update on public.classes
  for each row execute function private.enforce_tenant_consistency();
create trigger enrollments_tenant_check before insert or update on public.enrollments
  for each row execute function private.enforce_tenant_consistency();
create trigger sessions_tenant_check before insert or update on public.sessions
  for each row execute function private.enforce_tenant_consistency();
create trigger attendances_tenant_check before insert or update on public.attendances
  for each row execute function private.enforce_tenant_consistency();
create trigger invoices_tenant_check before insert or update on public.invoices
  for each row execute function private.enforce_tenant_consistency();
create trigger assessment_results_tenant_check before insert or update on public.assessment_results
  for each row execute function private.enforce_tenant_consistency();
create trigger coach_notes_tenant_check before insert or update on public.coach_notes
  for each row execute function private.enforce_tenant_consistency();
create trigger exercises_tenant_check before insert or update on public.exercises
  for each row execute function private.enforce_tenant_consistency();
create trigger exercise_recommendations_tenant_check before insert or update on public.exercise_recommendations
  for each row execute function private.enforce_tenant_consistency();

create or replace function private.protect_community_subscription_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
    and not private.is_platform_admin()
    and (
    new.status is distinct from old.status
    or new.plan is distinct from old.plan
    or new.trial_started_at is distinct from old.trial_started_at
    or new.trial_ends_at is distinct from old.trial_ends_at
  ) then
    raise exception using errcode = '42501', message = 'Only platform admins can change subscription fields.';
  end if;
  return new;
end;
$$;

create trigger protect_community_subscription_fields
  before update on public.communities
  for each row execute function private.protect_community_subscription_fields();

create or replace function private.protect_student_sensitive_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_admin()
    and not private.has_role(new.community_id, 'admin')
    and private.has_role(new.community_id, 'coach')
    and (
      new.birth_date is distinct from old.birth_date
      or new.parent_user_id is distinct from old.parent_user_id
      or new.racepushbike_rider_id is distinct from old.racepushbike_rider_id
      or new.is_active is distinct from old.is_active
    ) then
    raise exception using errcode = '42501', message = 'Coaches can update only student name and level.';
  end if;
  return new;
end;
$$;

create trigger protect_student_sensitive_fields
  before update on public.students
  for each row execute function private.protect_student_sensitive_fields();

-- Remove any broad default table grants and grant only authenticated access.
revoke all on all tables in schema public from anon, authenticated;
grant usage on type public.community_status, public.member_role,
  public.indicator_type, public.indicator_direction,
  public.attendance_status, public.invoice_status to authenticated;

grant select on public.profiles to authenticated;
grant update (full_name, phone) on public.profiles to authenticated;
grant select, insert, delete on public.platform_admins to authenticated;
grant select, insert, delete on public.communities to authenticated;
grant update (name, logo_url, status, plan, trial_started_at, trial_ends_at, settings)
  on public.communities to authenticated;
grant select, insert, update, delete on public.memberships to authenticated;
grant select, insert, update, delete on public.levels, public.skills,
  public.indicators to authenticated;
grant select, insert, update on public.students to authenticated;
grant select, insert, update, delete on public.classes, public.enrollments,
  public.sessions, public.attendances, public.invoices,
  public.assessment_results, public.coach_notes, public.exercises,
  public.exercise_recommendations to authenticated;

revoke all on function private.is_platform_admin() from public, anon;
revoke all on function private.is_member(uuid) from public, anon;
revoke all on function private.has_role(uuid, text) from public, anon;
revoke all on function private.community_readable(uuid) from public, anon;
revoke all on function private.community_writable(uuid) from public, anon;
revoke all on function private.is_parent_of(uuid) from public, anon;
revoke all on function private.coaches_student(uuid) from public, anon;
revoke all on function private.shares_readable_community_with(uuid) from public, anon;
revoke all on function public.create_community(text, text) from public, anon;
revoke all on function private.handle_new_user() from public, anon, authenticated;
revoke all on function private.enforce_tenant_consistency() from public, anon, authenticated;
revoke all on function private.prevent_level_community_change() from public, anon, authenticated;
revoke all on function private.protect_community_subscription_fields() from public, anon, authenticated;
revoke all on function private.protect_student_sensitive_fields() from public, anon, authenticated;

grant execute on function private.is_platform_admin() to authenticated;
grant execute on function private.is_member(uuid) to authenticated;
grant execute on function private.has_role(uuid, text) to authenticated;
grant execute on function private.community_readable(uuid) to authenticated;
grant execute on function private.community_writable(uuid) to authenticated;
grant execute on function private.is_parent_of(uuid) to authenticated;
grant execute on function private.coaches_student(uuid) to authenticated;
grant execute on function private.shares_readable_community_with(uuid) to authenticated;
grant execute on function public.create_community(text, text) to authenticated;

create policy profiles_read on public.profiles
  for select to authenticated
  using (
    id = (select auth.uid())
    or private.is_platform_admin()
    or private.shares_readable_community_with(id)
  );
create policy profiles_update_self on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or private.is_platform_admin())
  with check (id = (select auth.uid()) or private.is_platform_admin());

create policy platform_admins_platform_only on public.platform_admins
  for all to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

create policy communities_read_member on public.communities
  for select to authenticated
  using (private.community_readable(id));
create policy communities_create_platform_admin on public.communities
  for insert to authenticated
  with check (private.is_platform_admin());
create policy communities_update_admin on public.communities
  for update to authenticated
  using (private.is_platform_admin() or (private.has_role(id, 'admin') and private.community_writable(id)))
  with check (private.is_platform_admin() or (private.has_role(id, 'admin') and private.community_writable(id)));
create policy communities_delete_platform_admin on public.communities
  for delete to authenticated
  using (private.is_platform_admin());

create policy memberships_read_role_scoped on public.memberships
  for select to authenticated
  using (
    private.is_platform_admin()
    or (
      private.community_readable(community_id)
      and (private.has_role(community_id, 'admin') or user_id = (select auth.uid()))
    )
  );
create policy memberships_insert_admin on public.memberships
  for insert to authenticated
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
  );
create policy memberships_update_admin on public.memberships
  for update to authenticated
  using (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));
create policy memberships_delete_admin on public.memberships
  for delete to authenticated
  using (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));

create policy levels_read_member_or_template on public.levels
  for select to authenticated
  using (community_id is null or private.community_readable(community_id));
create policy levels_write_admin_or_platform on public.levels
  for all to authenticated
  using (private.is_platform_admin() or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin() or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id)));

create policy skills_read_member_or_template on public.skills
  for select to authenticated
  using (community_id is null or private.community_readable(community_id));
create policy skills_write_admin_or_platform on public.skills
  for all to authenticated
  using (private.is_platform_admin() or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin() or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id)));

create policy indicators_read_member_or_template on public.indicators
  for select to authenticated
  using (community_id is null or private.community_readable(community_id));
create policy indicators_write_admin_or_platform on public.indicators
  for all to authenticated
  using (private.is_platform_admin() or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin() or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id)));

create policy students_read_scoped on public.students
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and private.coaches_student(id))
    or (private.community_readable(community_id) and private.is_parent_of(id))
  );
create policy students_insert_admin on public.students
  for insert to authenticated
  with check (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));
create policy students_update_admin_or_coach on public.students
  for update to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(id) and private.community_writable(community_id))
  )
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(id) and private.community_writable(community_id))
  );
-- No DELETE policy: deactivate a student with is_active instead.

create policy classes_read_scoped on public.classes
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and coach_user_id = (select auth.uid()))
    or (private.community_readable(community_id) and exists (
      select 1 from public.enrollments e
      where e.class_id = classes.id and e.community_id = classes.community_id
        and private.is_parent_of(e.student_id)
    ))
  );
create policy classes_write_admin on public.classes
  for all to authenticated
  using (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));

create policy enrollments_read_scoped on public.enrollments
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and private.coaches_student(student_id))
    or (private.community_readable(community_id) and private.is_parent_of(student_id))
  );
create policy enrollments_write_admin on public.enrollments
  for all to authenticated
  using (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));

create policy sessions_read_scoped on public.sessions
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and exists (
      select 1 from public.classes c
      where c.id = sessions.class_id and c.community_id = sessions.community_id
        and c.coach_user_id = (select auth.uid())
    ))
    or (private.community_readable(community_id) and exists (
      select 1 from public.enrollments e
      where e.class_id = sessions.class_id and e.community_id = sessions.community_id
        and private.is_parent_of(e.student_id)
    ))
  );
create policy sessions_write_admin_or_coach on public.sessions
  for all to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.community_writable(community_id) and exists (
      select 1 from public.classes c
      where c.id = sessions.class_id and c.community_id = sessions.community_id
        and c.coach_user_id = (select auth.uid())
    ))
  )
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.community_writable(community_id) and exists (
      select 1 from public.classes c
      where c.id = sessions.class_id and c.community_id = sessions.community_id
        and c.coach_user_id = (select auth.uid())
    ))
  );

create policy attendances_read_scoped on public.attendances
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and private.coaches_student(student_id))
    or (private.community_readable(community_id) and private.is_parent_of(student_id))
  );
create policy attendances_write_admin_or_coach on public.attendances
  for all to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.community_writable(community_id) and private.coaches_student(student_id))
  )
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.community_writable(community_id) and private.coaches_student(student_id))
  );

create policy invoices_read_parent_or_admin on public.invoices
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and private.is_parent_of(student_id))
  );
create policy invoices_write_admin on public.invoices
  for all to authenticated
  using (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)))
  with check (private.is_platform_admin() or (private.has_role(community_id, 'admin') and private.community_writable(community_id)));

create policy assessment_results_read_scoped on public.assessment_results
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and private.coaches_student(student_id))
    or (private.community_readable(community_id) and private.is_parent_of(student_id))
  );
create policy assessment_results_insert_admin_or_coach on public.assessment_results
  for insert to authenticated
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recorded_by = (select auth.uid()) and private.community_writable(community_id))
  );
create policy assessment_results_update_admin_or_own_coach on public.assessment_results
  for update to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recorded_by = (select auth.uid()) and private.community_writable(community_id))
  )
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recorded_by = (select auth.uid()) and private.community_writable(community_id))
  );
create policy assessment_results_delete_admin_or_own_coach on public.assessment_results
  for delete to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recorded_by = (select auth.uid()) and private.community_writable(community_id))
  );

create policy coach_notes_read_scoped on public.coach_notes
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and private.coaches_student(student_id))
    or (private.community_readable(community_id) and private.is_parent_of(student_id) and visible_to_parent)
  );
create policy coach_notes_insert_admin_or_coach on public.coach_notes
  for insert to authenticated
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and author_id = (select auth.uid()) and private.community_writable(community_id))
  );
create policy coach_notes_update_admin_or_own_coach on public.coach_notes
  for update to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and author_id = (select auth.uid()) and private.community_writable(community_id))
  )
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and author_id = (select auth.uid()) and private.community_writable(community_id))
  );
create policy coach_notes_delete_admin_or_own_coach on public.coach_notes
  for delete to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and author_id = (select auth.uid()) and private.community_writable(community_id))
  );

create policy exercises_read_member_or_template on public.exercises
  for select to authenticated
  using (community_id is null or private.community_readable(community_id));
create policy exercises_write_admin_or_coach on public.exercises
  for all to authenticated
  using (
    private.is_platform_admin()
    or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (community_id is not null and private.has_role(community_id, 'coach') and private.community_writable(community_id))
  )
  with check (
    private.is_platform_admin()
    or (community_id is not null and private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (community_id is not null and private.has_role(community_id, 'coach') and private.community_writable(community_id))
  );

create policy exercise_recommendations_read_scoped on public.exercise_recommendations
  for select to authenticated
  using (
    private.is_platform_admin()
    or (private.community_readable(community_id) and private.has_role(community_id, 'admin'))
    or (private.community_readable(community_id) and private.coaches_student(student_id))
    or (private.community_readable(community_id) and private.is_parent_of(student_id))
  );
create policy exercise_recommendations_insert_admin_or_coach on public.exercise_recommendations
  for insert to authenticated
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recommended_by = (select auth.uid()) and private.community_writable(community_id))
  );
create policy exercise_recommendations_update_admin_or_own_coach on public.exercise_recommendations
  for update to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recommended_by = (select auth.uid()) and private.community_writable(community_id))
  )
  with check (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recommended_by = (select auth.uid()) and private.community_writable(community_id))
  );
create policy exercise_recommendations_delete_admin_or_own_coach on public.exercise_recommendations
  for delete to authenticated
  using (
    private.is_platform_admin()
    or (private.has_role(community_id, 'admin') and private.community_writable(community_id))
    or (private.has_role(community_id, 'coach') and private.coaches_student(student_id)
      and recommended_by = (select auth.uid()) and private.community_writable(community_id))
  );
