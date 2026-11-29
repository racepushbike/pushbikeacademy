-- Add safe community archiving and manual subscription plan requests.
alter table public.communities
  add column archived_at timestamptz;
revoke delete on public.communities from authenticated;

create table public.subscription_plans (
  code text primary key,
  name text not null,
  description text not null,
  max_riders integer check (max_riders is null or max_riders > 0),
  max_coaches integer check (max_coaches is null or max_coaches > 0),
  sort_order integer not null default 0,
  active boolean not null default true
);
alter table public.subscription_plans enable row level security;
create policy subscription_plans_read_authenticated
  on public.subscription_plans for select to authenticated using (active or private.is_platform_admin());
revoke all on public.subscription_plans from anon, authenticated;
grant select on public.subscription_plans to authenticated;

insert into public.subscription_plans (code, name, description, max_riders, max_coaches, sort_order)
values
  ('trial', 'Trial', 'Akses penuh selama masa uji coba 30 hari.', null, null, 10),
  ('komunitas', 'Komunitas', 'Untuk komunitas yang mengelola hingga 50 Rider dan 5 pelatih.', 50, 5, 20),
  ('akademi', 'Akademi', 'Untuk akademi dengan hingga 200 Rider dan 20 pelatih.', 200, 20, 30)
on conflict (code) do update set
  name = excluded.name,
  description = excluded.description,
  max_riders = excluded.max_riders,
  max_coaches = excluded.max_coaches,
  sort_order = excluded.sort_order,
  active = true;

create table public.subscription_plan_requests (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities (id) on delete cascade,
  requested_plan text not null references public.subscription_plans (code),
  requested_by uuid not null references auth.users (id),
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users (id),
  unique (id, community_id)
);
create unique index subscription_plan_requests_one_pending_per_community
  on public.subscription_plan_requests (community_id) where status = 'pending';
create index subscription_plan_requests_status_created_idx
  on public.subscription_plan_requests (status, created_at desc);
alter table public.subscription_plan_requests enable row level security;
create policy subscription_plan_requests_read_admin
  on public.subscription_plan_requests for select to authenticated
  using (private.is_platform_admin() or private.has_role(community_id, 'admin'));
create policy subscription_plan_requests_insert_admin
  on public.subscription_plan_requests for insert to authenticated
  with check (
    private.has_role(community_id, 'admin')
    and requested_by = (select auth.uid())
    and status = 'pending'
    and exists (select 1 from public.communities c where c.id = community_id and c.archived_at is null)
  );
revoke all on public.subscription_plan_requests from anon, authenticated;
grant select, insert on public.subscription_plan_requests to authenticated;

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
        and c.archived_at is null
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
        and c.archived_at is null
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

create or replace function public.archive_community(p_community_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_admin() and not private.has_role(p_community_id, 'admin') then
    raise exception using errcode = '42501', message = 'Only a community admin can archive this community.';
  end if;

  update public.communities
  set archived_at = pg_catalog.now()
  where id = p_community_id and archived_at is null;

  if not found then
    raise exception using errcode = 'P0002', message = 'Community does not exist or is already archived.';
  end if;
end;
$$;

create or replace function public.restore_community(p_community_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not private.is_platform_admin() then
    raise exception using errcode = '42501', message = 'Only platform admins can restore an archived community.';
  end if;

  update public.communities
  set archived_at = null
  where id = p_community_id and archived_at is not null;

  if not found then
    raise exception using errcode = 'P0002', message = 'Archived community not found.';
  end if;
end;
$$;

create or replace function public.review_subscription_plan_request(p_request_id uuid, p_approve boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  request_row public.subscription_plan_requests%rowtype;
  requested_max_riders integer;
  requested_max_coaches integer;
  active_rider_count integer;
  coach_count integer;
begin
  if not private.is_platform_admin() then
    raise exception using errcode = '42501', message = 'Only platform admins can review plan requests.';
  end if;

  select * into request_row
  from public.subscription_plan_requests
  where id = p_request_id and status = 'pending'
  for update;

  if not found then
    raise exception using errcode = 'P0002', message = 'Pending plan request not found.';
  end if;

  if p_approve then
    if request_row.requested_plan = 'trial' then
      raise exception using errcode = '23514', message = 'Trial is not a paid subscription plan.';
    end if;
    if exists (
      select 1 from public.communities
      where id = request_row.community_id
        and (archived_at is not null or status = 'suspended'::public.community_status)
    ) then
      raise exception using errcode = '23514', message = 'Archived or suspended communities cannot be activated.';
    end if;

    select max_riders, max_coaches into requested_max_riders, requested_max_coaches
    from public.subscription_plans
    where code = request_row.requested_plan and active;
    select count(*)::integer into active_rider_count
    from public.students where community_id = request_row.community_id and is_active;
    select count(*)::integer into coach_count
    from public.memberships where community_id = request_row.community_id and role = 'coach';
    if (requested_max_riders is not null and active_rider_count > requested_max_riders)
      or (requested_max_coaches is not null and coach_count > requested_max_coaches) then
      raise exception using errcode = '23514', message = 'Community exceeds the limits of the requested plan.';
    end if;

    update public.communities
    set plan = request_row.requested_plan,
        status = 'active'::public.community_status
    where id = request_row.community_id;
  end if;

  update public.subscription_plan_requests
  set status = case when p_approve then 'approved' else 'rejected' end,
      decided_at = pg_catalog.now(),
      decided_by = (select auth.uid())
  where id = p_request_id;
end;
$$;

revoke all on function public.archive_community(uuid) from public, anon;
grant execute on function public.archive_community(uuid) to authenticated;
revoke all on function public.restore_community(uuid) from public, anon;
grant execute on function public.restore_community(uuid) to authenticated;
revoke all on function public.review_subscription_plan_request(uuid, boolean) from public, anon;
grant execute on function public.review_subscription_plan_request(uuid, boolean) to authenticated;

create or replace function private.enforce_subscription_plan_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  plan_limit integer;
  current_total integer;
begin
  if private.is_platform_admin() then
    return new;
  end if;

  if tg_table_name = 'students' then
    select p.max_riders into plan_limit
    from public.communities c
    join public.subscription_plans p on p.code = c.plan and p.active
    where c.id = new.community_id;
    if plan_limit is null then return new; end if;
    select count(*)::integer into current_total
    from public.students s
    where s.community_id = new.community_id
      and s.is_active
      and (tg_op = 'INSERT' or s.id <> new.id);
    if current_total >= plan_limit then
      raise exception using errcode = '23514', message = 'Paket komunitas sudah mencapai batas Rider.';
    end if;
  elsif tg_table_name = 'memberships' and new.role = 'coach' then
    select p.max_coaches into plan_limit
    from public.communities c
    join public.subscription_plans p on p.code = c.plan and p.active
    where c.id = new.community_id;
    if plan_limit is null then return new; end if;
    select count(*)::integer into current_total
    from public.memberships m
    where m.community_id = new.community_id
      and m.role = 'coach'
      and (tg_op = 'INSERT' or m.id <> new.id);
    if current_total >= plan_limit then
      raise exception using errcode = '23514', message = 'Paket komunitas sudah mencapai batas pelatih.';
    end if;
  end if;

  return new;
end;
$$;

create trigger students_subscription_limit
  before insert or update of is_active, community_id on public.students
  for each row execute function private.enforce_subscription_plan_limits();
create trigger memberships_coach_subscription_limit
  before insert or update of role, community_id on public.memberships
  for each row execute function private.enforce_subscription_plan_limits();

revoke all on function private.enforce_subscription_plan_limits() from public, anon, authenticated;

create or replace function private.enforce_community_plan_change_limits()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  rider_limit integer;
  coach_limit integer;
  active_riders integer;
  coaches integer;
begin
  if new.plan is not distinct from old.plan then return new; end if;

  select max_riders, max_coaches into rider_limit, coach_limit
  from public.subscription_plans
  where code = new.plan and active;
  if not found then
    raise exception using errcode = '23514', message = 'Selected subscription plan is unavailable.';
  end if;

  select count(*)::integer into active_riders
  from public.students where community_id = new.id and is_active;
  select count(*)::integer into coaches
  from public.memberships where community_id = new.id and role = 'coach';
  if (rider_limit is not null and active_riders > rider_limit)
    or (coach_limit is not null and coaches > coach_limit) then
    raise exception using errcode = '23514', message = 'Community exceeds the limits of the selected plan.';
  end if;
  return new;
end;
$$;
create trigger communities_plan_limits
  before update of plan on public.communities
  for each row execute function private.enforce_community_plan_change_limits();
revoke all on function private.enforce_community_plan_change_limits() from public, anon, authenticated;
