-- Database foundation for parent-owned child profiles and class registration.
-- Existing students remain unchanged until an explicit, reviewed backfill is run.

create type public.registration_status as enum (
  'pending_payment', 'pending_verification', 'active', 'waitlisted', 'rejected', 'cancelled'
);

create table public.children (
  id uuid primary key default gen_random_uuid(),
  owner_user_id uuid not null references public.profiles (id) on delete restrict,
  full_name text not null check (char_length(btrim(full_name)) between 1 and 120),
  birth_date date not null,
  gender text check (gender is null or gender in ('male', 'female', 'other', 'undisclosed')),
  created_at timestamptz not null default now(),
  archived_at timestamptz
);
create index children_owner_user_id_idx on public.children (owner_user_id);
alter table public.children enable row level security;

create table public.child_health_info (
  child_id uuid primary key references public.children (id) on delete cascade,
  emergency_contact_name text,
  emergency_contact_phone text,
  medical_notes text,
  updated_at timestamptz not null default now()
);
alter table public.child_health_info enable row level security;

alter table public.students add column child_id uuid references public.children (id) on delete set null;
create index students_child_id_idx on public.students (child_id);
create unique index students_one_child_per_community_idx
  on public.students (community_id, child_id) where child_id is not null;

alter table public.classes
  add column registration_open boolean not null default false,
  add column registration_fee numeric not null default 0 check (registration_fee >= 0),
  add column min_age integer check (min_age is null or min_age >= 0),
  add column max_age integer check (max_age is null or max_age >= 0);
alter table public.classes
  add constraint classes_registration_age_range_check
  check (min_age is null or max_age is null or min_age <= max_age);

alter table public.communities
  add column public_registration_enabled boolean not null default false,
  add column approved_at timestamptz,
  add column approved_by uuid references auth.users (id) on delete set null;

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  class_id uuid not null references public.classes (id) on delete restrict,
  child_id uuid not null references public.children (id) on delete restrict,
  student_id uuid references public.students (id) on delete set null,
  registered_by uuid not null references auth.users (id) on delete restrict,
  status public.registration_status not null,
  payment_proof_path text,
  payment_note text,
  verified_by uuid references auth.users (id) on delete set null,
  verified_at timestamptz,
  rejected_reason text,
  created_at timestamptz not null default now(),
  unique (id, community_id),
  unique (id, community_id, child_id),
  check (registered_by is not null),
  check (payment_proof_path is null or payment_proof_path !~ '(^/|(^|/)\.\.(/|$))')
);
create index registrations_community_status_created_idx
  on public.registrations (community_id, status, created_at);
create index registrations_class_status_created_idx
  on public.registrations (class_id, status, created_at);
create index registrations_child_id_idx on public.registrations (child_id);
create index registrations_registered_by_idx on public.registrations (registered_by);
create unique index registrations_one_open_per_child_class_idx
  on public.registrations (class_id, child_id)
  where status not in ('rejected'::public.registration_status, 'cancelled'::public.registration_status);
alter table public.registrations enable row level security;

create table public.consents (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  child_id uuid not null references public.children (id) on delete restrict,
  registration_id uuid not null,
  user_id uuid not null references auth.users (id) on delete restrict,
  consent_type text not null check (consent_type in ('activity', 'injury_risk', 'media')),
  terms_version text not null check (char_length(btrim(terms_version)) between 1 and 80),
  terms_text text not null check (char_length(btrim(terms_text)) between 1 and 10000),
  accepted_at timestamptz not null default now(),
  unique (registration_id, consent_type),
  foreign key (registration_id, community_id, child_id)
    references public.registrations (id, community_id, child_id) on delete restrict
);
create index consents_community_idx on public.consents (community_id);
create index consents_user_idx on public.consents (user_id);
alter table public.consents enable row level security;

create or replace function private.child_owner(p_child_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.children ch
    where ch.id = p_child_id and ch.owner_user_id = (select auth.uid())
  );
$$;

create or replace function private.registration_admin(p_community_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select private.is_platform_admin()
    or (private.has_role(p_community_id, 'admin') and private.community_readable(p_community_id));
$$;

create or replace function private.registration_coach(p_class_id uuid)
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from public.classes c
    where c.id = p_class_id and c.coach_user_id = (select auth.uid())
      and private.community_readable(c.community_id)
      and private.has_role(c.community_id, 'coach')
  );
$$;

create or replace function private.enforce_student_child_owner()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_owner uuid;
begin
  if new.child_id is not null then
    select owner_user_id into v_owner from public.children where id = new.child_id;
    if not found or new.parent_user_id is null or new.parent_user_id is distinct from v_owner then
      raise exception using errcode = '23514', message = 'Student parent must own the linked child profile.';
    end if;
  end if;
  return new;
end;
$$;
create trigger students_child_owner_check
  before insert or update of child_id, parent_user_id on public.students
  for each row execute function private.enforce_student_child_owner();

create or replace function private.protect_student_child_link()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.child_id is distinct from old.child_id
    and not private.is_platform_admin()
    and not private.has_role(new.community_id, 'admin') then
    raise exception using errcode = '42501', message = 'Only a community admin can link a Rider to a child profile.';
  end if;
  return new;
end;
$$;
create trigger students_child_link_admin_only before update of child_id on public.students
  for each row execute function private.protect_student_child_link();

create or replace function private.enforce_registration_tenant()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare v_class_community uuid; v_child_owner uuid; v_student_community uuid; v_student_child uuid;
begin
  select community_id into v_class_community from public.classes where id = new.class_id;
  select owner_user_id into v_child_owner from public.children where id = new.child_id;
  if not found or v_class_community is distinct from new.community_id
    or v_child_owner is distinct from new.registered_by then
    raise exception using errcode = '23514', message = 'Registration class, community, child, and registrant must match.';
  end if;
  if new.student_id is not null then
    select community_id, child_id into v_student_community, v_student_child
    from public.students where id = new.student_id;
    if not found or v_student_community is distinct from new.community_id
      or v_student_child is distinct from new.child_id then
      raise exception using errcode = '23514', message = 'Registration student must match its community and child.';
    end if;
  end if;
  return new;
end;
$$;
create trigger registrations_tenant_check
  before insert or update on public.registrations
  for each row execute function private.enforce_registration_tenant();

create or replace function private.enforce_consent_owner()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.registrations r
    where r.id = new.registration_id and r.community_id = new.community_id
      and r.child_id = new.child_id and r.registered_by = new.user_id
  ) then
    raise exception using errcode = '23514', message = 'Consent must belong to the registration owner and child.';
  end if;
  return new;
end;
$$;
create trigger consents_owner_check before insert on public.consents
  for each row execute function private.enforce_consent_owner();

create or replace function private.class_occupied_seats(
  p_class_id uuid,
  p_exclude_child_id uuid default null,
  p_exclude_student_id uuid default null,
  p_exclude_registration_id uuid default null
)
returns integer
language sql stable security definer set search_path = ''
as $$
  select count(*)::integer from (
    select case when s.child_id is null then 'student:' || s.id::text else 'child:' || s.child_id::text end as seat
    from public.enrollments e join public.students s on s.id = e.student_id
    where e.class_id = p_class_id
      and e.student_id is distinct from p_exclude_student_id
      and (p_exclude_child_id is null or s.child_id is distinct from p_exclude_child_id)
    union
    select 'child:' || r.child_id::text as seat
    from public.registrations r
    where r.class_id = p_class_id
      and r.id is distinct from p_exclude_registration_id
      and r.child_id is distinct from p_exclude_child_id
      and r.status in ('pending_payment'::public.registration_status, 'pending_verification'::public.registration_status)
  ) occupied;
$$;

create or replace function private.activate_registration(p_registration_id uuid, p_verified_by uuid default null)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare r public.registrations%rowtype; ch public.children%rowtype; v_student_id uuid;
begin
  select * into r from public.registrations where id = p_registration_id for update;
  if not found then raise exception using errcode = 'P0002', message = 'Registration not found.'; end if;
  select * into ch from public.children where id = r.child_id;
  insert into public.memberships (community_id, user_id, role)
  values (r.community_id, ch.owner_user_id, 'parent'::public.member_role)
  on conflict (community_id, user_id, role) do nothing;

  select id into v_student_id from public.students
  where community_id = r.community_id and child_id = r.child_id;
  if v_student_id is null then
    insert into public.students (community_id, parent_user_id, child_id, name, birth_date)
    values (r.community_id, ch.owner_user_id, ch.id, ch.full_name, ch.birth_date)
    on conflict (community_id, child_id) where child_id is not null do nothing
    returning id into v_student_id;
    if v_student_id is null then
      select id into v_student_id from public.students
      where community_id = r.community_id and child_id = r.child_id;
    end if;
  end if;

  update public.registrations
  set status = 'active'::public.registration_status,
      student_id = v_student_id,
      verified_by = p_verified_by,
      verified_at = case when p_verified_by is null then null else pg_catalog.now() end
  where id = r.id;
  insert into public.enrollments (community_id, student_id, class_id)
  values (r.community_id, v_student_id, r.class_id)
  on conflict (student_id, class_id) do nothing;
  return v_student_id;
end;
$$;

create or replace function public.submit_registration(p_class_id uuid, p_child_id uuid, p_consents jsonb)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  v_user_id uuid := (select auth.uid());
  c public.classes%rowtype;
  ch public.children%rowtype;
  v_email_confirmed timestamptz;
  v_age integer;
  v_status public.registration_status;
  v_registration_id uuid;
  consent_item jsonb;
begin
  if v_user_id is null then raise exception using errcode = '42501', message = 'Sign in is required.'; end if;
  select email_confirmed_at into v_email_confirmed from auth.users where id = v_user_id;
  if v_email_confirmed is null then raise exception using errcode = '42501', message = 'Verify your email before registering.'; end if;
  if not exists (select 1 from public.profiles p where p.id = v_user_id and nullif(pg_catalog.btrim(p.phone), '') is not null) then
    raise exception using errcode = '22023', message = 'WhatsApp number is required in your profile.';
  end if;
  select * into ch from public.children where id = p_child_id and owner_user_id = v_user_id and archived_at is null;
  if not found then raise exception using errcode = '42501', message = 'Child profile not found or unavailable.'; end if;

  select * into c from public.classes where id = p_class_id for update;
  if not found or not c.is_active or not c.registration_open then
    raise exception using errcode = '23514', message = 'Class registration is closed.';
  end if;
  if ch.birth_date > current_date then
    raise exception using errcode = '23514', message = 'Child birth date cannot be in the future.';
  end if;
  if not exists (
    select 1 from public.communities co where co.id = c.community_id
      and co.public_registration_enabled and co.approved_at is not null
      and co.status <> 'suspended'::public.community_status and co.archived_at is null
      and (co.status = 'active'::public.community_status
        or (co.status = 'trial'::public.community_status and co.trial_ends_at > pg_catalog.now()))
  ) then raise exception using errcode = '23514', message = 'Community registration is not available.'; end if;

  v_age := pg_catalog.date_part('year', pg_catalog.age(current_date, ch.birth_date))::integer;
  if (c.min_age is not null and v_age < c.min_age) or (c.max_age is not null and v_age > c.max_age) then
    raise exception using errcode = '23514', message = 'Child age is outside the class range.';
  end if;
  if p_consents is null or pg_catalog.jsonb_typeof(p_consents) is distinct from 'array'
    or pg_catalog.jsonb_array_length(p_consents) <> 3
    or (select count(distinct item->>'consent_type') from pg_catalog.jsonb_array_elements(p_consents) as e(item)) <> 3
    or exists (
      select 1 from pg_catalog.jsonb_array_elements(p_consents) as e(item)
      where item->>'consent_type' is null
        or item->>'consent_type' not in ('activity', 'injury_risk', 'media')
        or item->>'accepted' is distinct from 'true'
        or nullif(pg_catalog.btrim(item->>'terms_version'), '') is null
        or nullif(pg_catalog.btrim(item->>'terms_text'), '') is null
    ) then
    raise exception using errcode = '22023', message = 'All three explicit consents and their terms snapshots are required.';
  end if;

  if c.capacity is null or private.class_occupied_seats(c.id) < c.capacity then
    if c.registration_fee > 0 then v_status := 'pending_payment'::public.registration_status;
    else v_status := 'active'::public.registration_status; end if;
  else
    v_status := 'waitlisted'::public.registration_status;
  end if;

  insert into public.registrations (community_id, class_id, child_id, registered_by, status, payment_note)
  values (c.community_id, c.id, ch.id, v_user_id, v_status, null)
  returning id into v_registration_id;

  for consent_item in select value from pg_catalog.jsonb_array_elements(p_consents)
  loop
    insert into public.consents (community_id, child_id, registration_id, user_id, consent_type, terms_version, terms_text)
    values (c.community_id, ch.id, v_registration_id, v_user_id,
      consent_item->>'consent_type', consent_item->>'terms_version', consent_item->>'terms_text');
  end loop;

  if v_status = 'active'::public.registration_status then
    perform private.activate_registration(v_registration_id, null);
  end if;
  return v_registration_id;
end;
$$;

create or replace function public.attach_payment_proof(p_registration_id uuid, p_path text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare r public.registrations%rowtype; parts text[];
begin
  select * into r from public.registrations where id = p_registration_id for update;
  if not found or r.registered_by is distinct from (select auth.uid()) then
    raise exception using errcode = '42501', message = 'Registration not found or access denied.';
  end if;
  parts := pg_catalog.string_to_array(p_path, '/');
  if r.status <> 'pending_payment'::public.registration_status
    or pg_catalog.cardinality(parts) <> 3
    or parts[1] <> r.community_id::text or parts[2] <> r.id::text
    or nullif(parts[3], '') is null or parts[3] in ('.', '..')
    or not exists (select 1 from storage.objects o where o.bucket_id = 'payment-proofs' and o.name = p_path) then
    raise exception using errcode = '23514', message = 'Uploaded payment proof is missing or does not match this registration.';
  end if;
  update public.registrations set payment_proof_path = p_path,
    status = 'pending_verification'::public.registration_status
  where id = r.id;
end;
$$;

create or replace function public.approve_registration(p_registration_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare r public.registrations%rowtype; c public.classes%rowtype; v_user uuid := (select auth.uid());
begin
  select * into r from public.registrations where id = p_registration_id;
  if not found then raise exception using errcode = 'P0002', message = 'Registration not found.'; end if;
  select * into c from public.classes where id = r.class_id for update;
  select * into r from public.registrations where id = p_registration_id for update;
  if not private.registration_admin(r.community_id)
    or not private.community_writable(r.community_id) then
    raise exception using errcode = '42501', message = 'Only an active community admin can approve registrations.';
  end if;
  if r.status <> 'pending_verification'::public.registration_status
    or (c.capacity is not null and private.class_occupied_seats(c.id, r.child_id, null, r.id) >= c.capacity) then
    raise exception using errcode = '23514', message = 'Registration is not awaiting verification or class capacity is unavailable.';
  end if;
  perform private.activate_registration(r.id, v_user);
end;
$$;

create or replace function public.reject_registration(p_registration_id uuid, p_reason text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare r public.registrations%rowtype;
begin
  select * into r from public.registrations where id = p_registration_id;
  if not found then raise exception using errcode = 'P0002', message = 'Registration not found.'; end if;
  perform 1 from public.classes where id = r.class_id for update;
  select * into r from public.registrations where id = p_registration_id for update;
  if not private.registration_admin(r.community_id)
    or not private.community_writable(r.community_id) then
    raise exception using errcode = '42501', message = 'Only an active community admin can reject registrations.';
  end if;
  if r.status not in ('pending_payment'::public.registration_status, 'pending_verification'::public.registration_status, 'waitlisted'::public.registration_status)
    or nullif(pg_catalog.btrim(p_reason), '') is null then
    raise exception using errcode = '23514', message = 'Only a pending registration can be rejected with a reason.';
  end if;
  update public.registrations set status = 'rejected'::public.registration_status, rejected_reason = pg_catalog.btrim(p_reason), verified_by = (select auth.uid()), verified_at = pg_catalog.now()
  where id = r.id;
end;
$$;

create or replace function public.cancel_registration(p_registration_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
declare r public.registrations%rowtype; v_child_owner uuid;
begin
  select * into r from public.registrations where id = p_registration_id;
  if not found then raise exception using errcode = 'P0002', message = 'Registration not found.'; end if;
  perform 1 from public.classes where id = r.class_id for update;
  select * into r from public.registrations where id = p_registration_id for update;
  select owner_user_id into v_child_owner from public.children where id = r.child_id;
  if v_child_owner is distinct from (select auth.uid())
    and not private.registration_admin(r.community_id) then
    raise exception using errcode = '42501', message = 'Only the parent or community admin can cancel this registration.';
  end if;
  if r.status in ('rejected'::public.registration_status, 'cancelled'::public.registration_status) then
    raise exception using errcode = '23514', message = 'Registration is already closed.';
  end if;
  if r.status = 'active'::public.registration_status then
    delete from public.enrollments where community_id = r.community_id and class_id = r.class_id and student_id = r.student_id;
  end if;
  update public.registrations set status = 'cancelled'::public.registration_status where id = r.id;
end;
$$;

create or replace function public.promote_from_waitlist(p_registration_id uuid)
returns public.registration_status
language plpgsql security definer set search_path = ''
as $$
declare r public.registrations%rowtype; c public.classes%rowtype; v_status public.registration_status;
begin
  select * into r from public.registrations where id = p_registration_id;
  if not found then raise exception using errcode = 'P0002', message = 'Registration not found.'; end if;
  select * into c from public.classes where id = r.class_id for update;
  select * into r from public.registrations where id = p_registration_id for update;
  if not private.registration_admin(r.community_id)
    or not private.community_writable(r.community_id) then
    raise exception using errcode = '42501', message = 'Only an active community admin can promote the waitlist.';
  end if;
  if r.status <> 'waitlisted'::public.registration_status
    or exists (select 1 from public.registrations earlier where earlier.class_id = r.class_id
      and earlier.status = 'waitlisted'::public.registration_status
      and (earlier.created_at, earlier.id) < (r.created_at, r.id))
    or (c.capacity is not null and private.class_occupied_seats(c.id, r.child_id, null, r.id) >= c.capacity) then
    raise exception using errcode = '23514', message = 'Waitlist position or class capacity does not allow promotion.';
  end if;
  if c.registration_fee > 0 then
    v_status := 'pending_payment'::public.registration_status;
    update public.registrations set status = v_status where id = r.id;
  else
    v_status := 'active'::public.registration_status;
    update public.registrations set status = v_status where id = r.id;
    perform private.activate_registration(r.id, null);
  end if;
  return v_status;
end;
$$;

create or replace function private.enforce_enrollment_capacity()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare c public.classes%rowtype; v_child uuid;
begin
  select * into c from public.classes where id = new.class_id for update;
  if not found or c.community_id is distinct from new.community_id then
    raise exception using errcode = '23514', message = 'Enrollment class and community must match.';
  end if;
  select child_id into v_child from public.students where id = new.student_id;
  if c.capacity is not null and private.class_occupied_seats(c.id, v_child, new.student_id, null) >= c.capacity then
    raise exception using errcode = '23514', message = 'Class capacity has been reached.';
  end if;
  return new;
end;
$$;
create trigger enrollments_capacity_check before insert or update of class_id, community_id, student_id on public.enrollments
  for each row execute function private.enforce_enrollment_capacity();

create or replace function private.enforce_class_capacity_change()
returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if new.capacity is not null and new.capacity < private.class_occupied_seats(new.id) then
    raise exception using errcode = '23514', message = 'Capacity cannot be reduced below current enrollments and payment reservations.';
  end if;
  return new;
end;
$$;
create trigger classes_capacity_change_check before update of capacity on public.classes
  for each row execute function private.enforce_class_capacity_change();

create or replace function public.get_public_community(p_slug text)
returns table (name text, slug text, logo_url text, classes jsonb)
language sql stable security definer set search_path = ''
as $$
  select co.name, co.slug, co.logo_url,
    coalesce((
      select pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object(
        'id', c.id, 'name', c.name, 'schedule', c.schedule, 'location', c.location,
        'registration_fee', c.registration_fee, 'min_age', c.min_age, 'max_age', c.max_age,
        'remaining_capacity', case when c.capacity is null then null else greatest(0, c.capacity - private.class_occupied_seats(c.id)) end
      ) order by c.name)
      from public.classes c where c.community_id = co.id and c.is_active and c.registration_open
    ), '[]'::jsonb)
  from public.communities co
  where co.slug = p_slug and co.public_registration_enabled and co.approved_at is not null
    and co.archived_at is null and co.status <> 'suspended'::public.community_status
    and (co.status = 'active'::public.community_status
      or (co.status = 'trial'::public.community_status and co.trial_ends_at > pg_catalog.now()));
$$;

-- RLS: global profiles belong to parents; staff access requires a real community relationship.
create policy children_read_owner_or_community_staff on public.children
  for select to authenticated using (
    owner_user_id = (select auth.uid()) or private.is_platform_admin()
    or exists (select 1 from public.students s where s.child_id = children.id
      and private.registration_admin(s.community_id))
    or exists (select 1 from public.registrations r where r.child_id = children.id
      and r.status not in ('rejected'::public.registration_status, 'cancelled'::public.registration_status)
      and private.registration_admin(r.community_id))
    or exists (select 1 from public.students s join public.enrollments e on e.student_id = s.id
      join public.classes c on c.id = e.class_id and c.community_id = e.community_id
      where s.child_id = children.id and private.registration_coach(c.id))
  );
create policy children_insert_owner on public.children
  for insert to authenticated with check (owner_user_id = (select auth.uid()));
create policy children_update_owner on public.children
  for update to authenticated using (owner_user_id = (select auth.uid()))
  with check (owner_user_id = (select auth.uid()));

create policy child_health_read_scoped on public.child_health_info
  for select to authenticated using (
    private.child_owner(child_id) or private.is_platform_admin()
    or exists (select 1 from public.students s where s.child_id = child_health_info.child_id
      and private.registration_admin(s.community_id))
    or exists (select 1 from public.registrations r where r.child_id = child_health_info.child_id
      and r.status not in ('rejected'::public.registration_status, 'cancelled'::public.registration_status)
      and private.registration_admin(r.community_id))
    or exists (select 1 from public.students s join public.enrollments e on e.student_id = s.id
      join public.classes c on c.id = e.class_id and c.community_id = e.community_id
      where s.child_id = child_health_info.child_id and private.registration_coach(c.id))
  );
create policy child_health_insert_owner on public.child_health_info
  for insert to authenticated with check (private.child_owner(child_id));
create policy child_health_update_owner on public.child_health_info
  for update to authenticated using (private.child_owner(child_id))
  with check (private.child_owner(child_id));

create policy registrations_read_scoped on public.registrations
  for select to authenticated using (
    registered_by = (select auth.uid()) or private.registration_admin(community_id)
    or (status = 'active'::public.registration_status and private.registration_coach(class_id))
  );
create policy consents_read_scoped on public.consents
  for select to authenticated using (
    user_id = (select auth.uid()) or private.registration_admin(community_id)
  );
-- Only parent-owned child linkage can be set on existing community Rider rows.
create or replace function private.enforce_registration_publication()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if (select auth.uid()) is not null and not private.is_platform_admin()
    and (new.approved_at is distinct from old.approved_at or new.approved_by is distinct from old.approved_by) then
    raise exception using errcode = '42501', message = 'Only platform admins can approve public registration.';
  end if;
  if new.public_registration_enabled and new.approved_at is null then
    raise exception using errcode = '23514', message = 'Public registration requires platform approval.';
  end if;
  return new;
end;
$$;
create trigger communities_registration_approval_check before insert or update on public.communities
  for each row execute function private.enforce_registration_publication();

-- Explicit grants: no direct status changes or permanent deletion for these records.
revoke all on public.children, public.child_health_info, public.registrations, public.consents from anon, authenticated;
grant select, insert, update on public.children, public.child_health_info to authenticated;
grant select on public.registrations, public.consents to authenticated;
grant insert on public.consents to authenticated;
grant update (child_id) on public.students to authenticated;
grant update (registration_open, registration_fee, min_age, max_age) on public.classes to authenticated;
grant update (public_registration_enabled) on public.communities to authenticated;
grant update (approved_at, approved_by) on public.communities to authenticated;
grant usage on type public.registration_status to authenticated;

revoke all on function private.child_owner(uuid),
  private.registration_admin(uuid), private.registration_coach(uuid), private.enforce_student_child_owner(),
  private.protect_student_child_link(),
  private.enforce_registration_tenant(), private.enforce_consent_owner(), private.class_occupied_seats(uuid, uuid, uuid, uuid),
  private.activate_registration(uuid, uuid), private.enforce_enrollment_capacity(), private.enforce_class_capacity_change(), private.enforce_registration_publication()
  from public, anon, authenticated;
grant execute on function private.child_owner(uuid),
  private.registration_admin(uuid), private.registration_coach(uuid)
  to authenticated;

revoke all on function public.submit_registration(uuid, uuid, jsonb), public.attach_payment_proof(uuid, text),
  public.approve_registration(uuid), public.reject_registration(uuid, text), public.cancel_registration(uuid),
  public.promote_from_waitlist(uuid), public.get_public_community(text) from public, anon, authenticated;
grant execute on function public.submit_registration(uuid, uuid, jsonb), public.attach_payment_proof(uuid, text),
  public.approve_registration(uuid), public.reject_registration(uuid, text), public.cancel_registration(uuid),
  public.promote_from_waitlist(uuid) to authenticated;
grant execute on function public.get_public_community(text) to anon, authenticated;

-- Private proofs; object names follow community_id/registration_id/file-name.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('payment-proofs', 'payment-proofs', false, 10485760, array['image/jpeg','image/png','image/webp','application/pdf']::text[])
on conflict (id) do update set name = excluded.name, public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create policy payment_proofs_upload_owner on storage.objects
  for insert to authenticated with check (
    bucket_id = 'payment-proofs'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (select 1 from public.registrations r
      where r.community_id::text = (storage.foldername(name))[1]
        and r.id::text = (storage.foldername(name))[2]
        and r.registered_by = (select auth.uid())
        and r.status = 'pending_payment'::public.registration_status)
  );
create policy payment_proofs_replace_owner on storage.objects
  for update to authenticated using (
    bucket_id = 'payment-proofs'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (select 1 from public.registrations r
      where r.community_id::text = (storage.foldername(name))[1]
        and r.id::text = (storage.foldername(name))[2]
        and r.registered_by = (select auth.uid())
        and r.status = 'pending_payment'::public.registration_status)
  ) with check (
    bucket_id = 'payment-proofs'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (select 1 from public.registrations r
      where r.community_id::text = (storage.foldername(name))[1]
        and r.id::text = (storage.foldername(name))[2]
        and r.registered_by = (select auth.uid())
        and r.status = 'pending_payment'::public.registration_status)
  );
create policy payment_proofs_read_admin on storage.objects
  for select to authenticated using (
    bucket_id = 'payment-proofs'
    and exists (select 1 from public.registrations r
      where r.community_id::text = (storage.foldername(name))[1]
        and r.id::text = (storage.foldername(name))[2]
        and private.registration_admin(r.community_id))
  );
create policy payment_proofs_read_owner on storage.objects
  for select to authenticated using (
    bucket_id = 'payment-proofs'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (select 1 from public.registrations r
      where r.community_id::text = (storage.foldername(name))[1]
        and r.id::text = (storage.foldername(name))[2]
        and r.registered_by = (select auth.uid()))
  );

comment on table public.children is 'Global parent-owned child profiles. Community users see a child only through a linked student or registration.';
comment on table public.child_health_info is 'Sensitive health and emergency contact data with owner, related community admin, and assigned coach read access.';
comment on table public.registrations is 'Parent self-registration for recurring classes; pending and active records reserve class capacity.';
comment on table public.consents is 'Append-only snapshot of parent consent text accepted at registration time.';
comment on column public.students.child_id is 'Optional link to the global child profile; existing rows intentionally remain unlinked pending reviewed backfill.';
comment on function public.submit_registration(uuid, uuid, jsonb) is 'p_consents is an array of three {consent_type, accepted:true, terms_version, terms_text} snapshots.';
