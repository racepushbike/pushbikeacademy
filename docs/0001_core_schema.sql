-- 0001_core_schema.sql  (DRAF)
-- Agent: letakkan di supabase/migrations/ dengan nama bertimestamp,
-- lalu validasi dengan `supabase db reset`. Policy RLS dibuat di migrasi 0002
-- berdasarkan docs/ACCESS-RULES.md. Sampai policy ada, semua akses TERTOLAK (aman).

-- ENUM -----------------------------------------------------------------
create type community_status as enum ('trial', 'active', 'expired', 'suspended');
create type member_role as enum ('admin', 'coach', 'parent');
create type indicator_type as enum ('score', 'checklist', 'rubric', 'measured');
create type indicator_direction as enum ('higher_better', 'lower_better');
create type attendance_status as enum ('present', 'excused', 'sick', 'absent');
create type invoice_status as enum ('unpaid', 'paid', 'void');

-- AKUN & KOMUNITAS --------------------------------------------------------
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  phone text,
  created_at timestamptz not null default now()
);

create table platform_admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table communities (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  logo_url text,
  status community_status not null default 'trial',
  plan text not null default 'trial',
  trial_started_at timestamptz not null default now(),
  trial_ends_at timestamptz not null default (now() + interval '30 days'),
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table memberships (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  user_id uuid not null references profiles (id) on delete cascade,
  role member_role not null,
  created_at timestamptz not null default now(),
  unique (community_id, user_id, role)
);
create index on memberships (user_id);
create index on memberships (community_id);

-- KURIKULUM (community_id NULL = template bawaan platform) ------------------
create table levels (
  id uuid primary key default gen_random_uuid(),
  community_id uuid references communities (id) on delete cascade,
  name text not null,
  sort_order int not null default 0,
  pass_rule jsonb not null default '{"type":"all_indicators"}'::jsonb,
  created_at timestamptz not null default now()
);
create index on levels (community_id);

create table skills (
  id uuid primary key default gen_random_uuid(),
  community_id uuid references communities (id) on delete cascade,
  level_id uuid not null references levels (id) on delete cascade,
  name text not null,
  sort_order int not null default 0
);
create index on skills (community_id);
create index on skills (level_id);

create table indicators (
  id uuid primary key default gen_random_uuid(),
  community_id uuid references communities (id) on delete cascade,
  skill_id uuid not null references skills (id) on delete cascade,
  name text not null,
  type indicator_type not null,
  unit text,
  direction indicator_direction not null default 'higher_better',
  target numeric,
  config jsonb not null default '{}'::jsonb,
  sort_order int not null default 0
);
create index on indicators (community_id);
create index on indicators (skill_id);

-- PESERTA, KELAS, ABSENSI ---------------------------------------------------
create table students (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  parent_user_id uuid references profiles (id) on delete set null,
  name text not null,
  birth_date date,
  current_level_id uuid references levels (id) on delete set null,
  racepushbike_rider_id text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on students (community_id);
create index on students (parent_user_id);

create table classes (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  coach_user_id uuid references profiles (id) on delete set null,
  name text not null,
  schedule text,
  location text,
  capacity int,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index on classes (community_id);
create index on classes (coach_user_id);

create table enrollments (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  student_id uuid not null references students (id) on delete cascade,
  class_id uuid not null references classes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (student_id, class_id)
);
create index on enrollments (community_id);
create index on enrollments (class_id);

create table sessions (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  class_id uuid not null references classes (id) on delete cascade,
  session_date date not null,
  created_at timestamptz not null default now(),
  unique (class_id, session_date)
);
create index on sessions (community_id);

create table attendances (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  session_id uuid not null references sessions (id) on delete cascade,
  student_id uuid not null references students (id) on delete cascade,
  status attendance_status not null default 'present',
  recorded_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (session_id, student_id)
);
create index on attendances (community_id);
create index on attendances (student_id);

-- IURAN -----------------------------------------------------------------------
create table invoices (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  student_id uuid not null references students (id) on delete cascade,
  title text not null,
  amount bigint not null check (amount >= 0),
  due_date date,
  status invoice_status not null default 'unpaid',
  paid_at timestamptz,
  note text,
  created_at timestamptz not null default now()
);
create index on invoices (community_id);
create index on invoices (student_id);

-- PENILAIAN, CATATAN, REKOMENDASI LATIHAN ------------------------------------
create table assessment_results (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  student_id uuid not null references students (id) on delete cascade,
  indicator_id uuid not null references indicators (id) on delete restrict,
  value_num numeric,
  value_text text,
  condition_note text,
  recorded_by uuid references profiles (id) on delete set null,
  assessed_at timestamptz not null default now(),
  check (value_num is not null or value_text is not null)
);
create index on assessment_results (community_id);
create index on assessment_results (student_id, indicator_id, assessed_at desc);

create table coach_notes (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  student_id uuid not null references students (id) on delete cascade,
  session_id uuid references sessions (id) on delete set null,
  author_id uuid references profiles (id) on delete set null,
  body text not null,
  visible_to_parent boolean not null default true,
  created_at timestamptz not null default now()
);
create index on coach_notes (community_id);
create index on coach_notes (student_id);

create table exercises (
  id uuid primary key default gen_random_uuid(),
  community_id uuid references communities (id) on delete cascade,
  indicator_id uuid references indicators (id) on delete set null,
  name text not null,
  description text,
  media_url text,
  dosage text,
  min_age int,
  max_age int,
  created_at timestamptz not null default now()
);
create index on exercises (community_id);

create table exercise_recommendations (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references communities (id) on delete cascade,
  student_id uuid not null references students (id) on delete cascade,
  exercise_id uuid references exercises (id) on delete set null,
  custom_text text,
  note text,
  recommended_by uuid references profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  check (exercise_id is not null or custom_text is not null)
);
create index on exercise_recommendations (community_id);
create index on exercise_recommendations (student_id);

-- RLS: aktifkan di semua tabel (policy di migrasi 0002) ----------------------
alter table profiles enable row level security;
alter table platform_admins enable row level security;
alter table communities enable row level security;
alter table memberships enable row level security;
alter table levels enable row level security;
alter table skills enable row level security;
alter table indicators enable row level security;
alter table students enable row level security;
alter table classes enable row level security;
alter table enrollments enable row level security;
alter table sessions enable row level security;
alter table attendances enable row level security;
alter table invoices enable row level security;
alter table assessment_results enable row level security;
alter table coach_notes enable row level security;
alter table exercises enable row level security;
alter table exercise_recommendations enable row level security;
