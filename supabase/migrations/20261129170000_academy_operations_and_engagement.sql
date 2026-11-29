-- Add actual_coach_user_id to sessions, plus race_results and announcements tables with RLS.

alter table public.sessions
  add column actual_coach_user_id uuid references auth.users (id) on delete set null;

create index sessions_actual_coach_idx on public.sessions (community_id, actual_coach_user_id);

-- Race results (manual now, ready for racepushbike.com sync later)
create table public.race_results (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  student_id uuid not null references public.students (id) on delete cascade,
  event_name text not null check (char_length(btrim(event_name)) between 1 and 160),
  event_date date not null,
  category text,
  position text,
  notes text,
  source text not null default 'manual' check (source in ('manual', 'racepushbike')),
  external_event_id text,
  external_result_id text,
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index race_results_community_student_idx on public.race_results (community_id, student_id, event_date desc);
create unique index race_results_external_unique_idx
  on public.race_results (community_id, source, external_result_id)
  where external_result_id is not null;

alter table public.race_results enable row level security;

create policy race_results_read_scoped on public.race_results
  for select using (
    private.is_platform_admin()
    or (
      private.community_readable(community_id)
      and (
        private.has_role(community_id, 'admin')
        or (private.has_role(community_id, 'coach') and private.coaches_student(student_id))
        or (private.has_role(community_id, 'parent') and private.is_parent_of(student_id))
      )
    )
  );

create policy race_results_write_staff on public.race_results
  for all using (
    private.is_platform_admin()
    or (
      private.community_writable(community_id)
      and (
        private.has_role(community_id, 'admin')
        or (private.has_role(community_id, 'coach') and private.coaches_student(student_id))
      )
    )
  )
  with check (
    private.is_platform_admin()
    or (
      private.community_writable(community_id)
      and (
        private.has_role(community_id, 'admin')
        or (private.has_role(community_id, 'coach') and private.coaches_student(student_id))
      )
    )
  );

-- Club announcements (community-wide or class-specific)
create table public.announcements (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  class_id uuid references public.classes (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 160),
  content text not null check (char_length(btrim(content)) between 1 and 4000),
  created_by uuid references auth.users (id) on delete set null,
  created_at timestamptz not null default now()
);

create index announcements_community_created_idx on public.announcements (community_id, created_at desc);

alter table public.announcements enable row level security;

create policy announcements_read_members on public.announcements
  for select using (
    private.is_platform_admin()
    or (
      private.community_readable(community_id)
      and (
        private.has_role(community_id, 'admin')
        or private.has_role(community_id, 'coach')
        or (
          private.has_role(community_id, 'parent')
          and (
            class_id is null
            or exists (
              select 1
              from public.enrollments e
              join public.students s on s.id = e.student_id
              where e.class_id = announcements.class_id
                and s.parent_user_id = (select auth.uid())
            )
          )
        )
      )
    )
  );

create policy announcements_write_staff on public.announcements
  for all using (
    private.is_platform_admin()
    or (
      private.community_writable(community_id)
      and (
        private.has_role(community_id, 'admin')
        or private.has_role(community_id, 'coach')
      )
    )
  )
  with check (
    private.is_platform_admin()
    or (
      private.community_writable(community_id)
      and (
        private.has_role(community_id, 'admin')
        or private.has_role(community_id, 'coach')
      )
    )
  );
