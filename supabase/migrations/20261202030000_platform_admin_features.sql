-- Super Admin platform features:
-- 1. platform_subscription_payments (SaaS billing ledger)
-- 2. platform_announcements (global broadcast banner)
-- 3. subscription_plans UPDATE policy for Super Admin
-- 4. global exercises (community_id is null) write policy for Super Admin
-- 5. transfer_community_owner RPC

create table if not exists public.platform_subscription_payments (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  plan_code text not null,
  amount_idr integer not null check (amount_idr >= 0),
  period_months integer not null default 1 check (period_months >= 1 and period_months <= 36),
  paid_at date not null default current_date,
  notes text not null default '',
  recorded_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists platform_subscription_payments_paid_at_idx
  on public.platform_subscription_payments (paid_at desc, created_at desc);

alter table public.platform_subscription_payments enable row level security;

create policy "platform_subscription_payments_all_platform_admin"
  on public.platform_subscription_payments
  for all
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

create table if not exists public.platform_announcements (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  content text not null,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.platform_announcements enable row level security;

create policy "platform_announcements_select_authenticated"
  on public.platform_announcements
  for select
  to authenticated
  using (is_active = true or private.is_platform_admin());

create policy "platform_announcements_write_platform_admin"
  on public.platform_announcements
  for all
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

-- Allow Super Admin to update subscription_plans pricing & limits
drop policy if exists subscription_plans_update_platform_admin on public.subscription_plans;
create policy subscription_plans_update_platform_admin
  on public.subscription_plans
  for update
  to authenticated
  using (private.is_platform_admin())
  with check (private.is_platform_admin());

-- Allow Super Admin to manage global exercises (community_id is null)
drop policy if exists exercises_global_write_platform_admin on public.exercises;
create policy exercises_global_write_platform_admin
  on public.exercises
  for all
  to authenticated
  using (community_id is null and private.is_platform_admin())
  with check (community_id is null and private.is_platform_admin());

-- Transfer community ownership to another existing admin in the same community
create or replace function public.transfer_community_owner(
  p_community_id uuid,
  p_new_owner_user_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_earliest timestamptz;
begin
  if not private.is_platform_admin() then
    raise exception using errcode = '42501', message = 'Only Super Admin can transfer community ownership.';
  end if;

  if not exists (
    select 1
    from public.memberships m
    where m.community_id = p_community_id
      and m.user_id = p_new_owner_user_id
      and m.role = 'admin'
  ) then
    raise exception using errcode = '23514', message = 'Target user must already be an admin of this community.';
  end if;

  select min(m.created_at) into v_earliest
  from public.memberships m
  where m.community_id = p_community_id
    and m.role = 'admin';

  update public.memberships
  set created_at = coalesce(v_earliest, now()) - interval '1 second'
  where community_id = p_community_id
    and user_id = p_new_owner_user_id
    and role = 'admin';
end;
$$;

revoke all on function public.transfer_community_owner(uuid, uuid) from public, anon;
grant execute on function public.transfer_community_owner(uuid, uuid) to authenticated;
