-- 1. Allow active community coaches to manage curricula, levels, skills, and indicators
-- 2. Allow any active coach in the community to act as substitute coach (attendance, assessments, notes, level-up)
-- 3. Allow parents to view race_results for their own linked Rider

-- Curricula: allow coach write
drop policy if exists curricula_insert_coach on public.curricula;
create policy curricula_insert_coach on public.curricula
  for insert to authenticated
  with check (
    private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  );

drop policy if exists curricula_update_coach on public.curricula;
create policy curricula_update_coach on public.curricula
  for update to authenticated
  using (
    private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  )
  with check (
    private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  );

-- Levels: allow coach write
drop policy if exists levels_write_coach on public.levels;
create policy levels_write_coach on public.levels
  for all to authenticated
  using (
    community_id is not null
    and private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  )
  with check (
    community_id is not null
    and private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  );

-- Skills: allow coach write
drop policy if exists skills_write_coach on public.skills;
create policy skills_write_coach on public.skills
  for all to authenticated
  using (
    community_id is not null
    and private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  )
  with check (
    community_id is not null
    and private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  );

-- Indicators: allow coach write
drop policy if exists indicators_write_coach on public.indicators;
create policy indicators_write_coach on public.indicators
  for all to authenticated
  using (
    community_id is not null
    and private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  )
  with check (
    community_id is not null
    and private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  );

-- Substitute coach support: any active coach in the same community can view & assist students/classes
create or replace function private.coaches_student(p_student_id uuid)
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
      and private.has_role(s.community_id, 'coach')
  );
$$;

-- Allow coaches in the community to read classes, enrollments, sessions, attendances for substitute coaching
drop policy if exists classes_select_coach_community on public.classes;
create policy classes_select_coach_community on public.classes
  for select to authenticated
  using (private.has_role(community_id, 'coach'));

drop policy if exists enrollments_select_coach_community on public.enrollments;
create policy enrollments_select_coach_community on public.enrollments
  for select to authenticated
  using (private.has_role(community_id, 'coach'));

drop policy if exists sessions_coach_community on public.sessions;
create policy sessions_coach_community on public.sessions
  for all to authenticated
  using (private.has_role(community_id, 'coach'))
  with check (
    private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  );

drop policy if exists attendances_coach_community on public.attendances;
create policy attendances_coach_community on public.attendances
  for all to authenticated
  using (private.has_role(community_id, 'coach'))
  with check (
    private.has_role(community_id, 'coach')
    and private.community_writable(community_id)
  );

-- Allow parents to read race_results of their own linked Rider
drop policy if exists race_results_select_parent on public.race_results;
create policy race_results_select_parent on public.race_results
  for select to authenticated
  using (
    exists (
      select 1
      from public.students s
      where s.id = race_results.student_id
        and s.parent_user_id = (select auth.uid())
    )
  );
