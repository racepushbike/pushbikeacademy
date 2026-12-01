-- Immutable audit log for sensitive Super Admin actions

create table if not exists public.platform_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_user_id uuid references auth.users(id) on delete set null,
  action text not null,
  target_community_id uuid references public.communities(id) on delete set null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index if not exists platform_audit_logs_created_at_idx
  on public.platform_audit_logs (created_at desc);

alter table public.platform_audit_logs enable row level security;

create policy "platform_audit_logs_select_platform_admin"
  on public.platform_audit_logs
  for select
  to authenticated
  using (private.is_platform_admin());

create policy "platform_audit_logs_insert_platform_admin"
  on public.platform_audit_logs
  for insert
  to authenticated
  with check (private.is_platform_admin());
