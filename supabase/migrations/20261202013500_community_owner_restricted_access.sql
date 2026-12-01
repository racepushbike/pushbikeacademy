-- Restrict Kas Komunitas, Pengaturan komunitas, and Paket (langganan)
-- to the primary admin / community owner (earliest admin membership).

create or replace function private.is_community_owner(p_community_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (
    select m.user_id
    from public.memberships m
    where m.community_id = p_community_id
      and m.role = 'admin'
    order by m.created_at asc
    limit 1
  ) = (select auth.uid());
$$;

revoke all on function private.is_community_owner(uuid) from public, anon;
grant execute on function private.is_community_owner(uuid) to authenticated;

-- 1. Restrict cash_transactions to community owner
drop policy if exists "cash_transactions_select_admin" on public.cash_transactions;
create policy "cash_transactions_select_admin"
  on public.cash_transactions for select to authenticated
  using (private.is_community_owner(community_id));

drop policy if exists "cash_transactions_insert_admin" on public.cash_transactions;
create policy "cash_transactions_insert_admin"
  on public.cash_transactions for insert to authenticated
  with check (private.is_community_owner(community_id) and private.community_writable(community_id));

drop policy if exists "cash_transactions_update_admin" on public.cash_transactions;
create policy "cash_transactions_update_admin"
  on public.cash_transactions for update to authenticated
  using (private.is_community_owner(community_id) and private.community_writable(community_id))
  with check (private.is_community_owner(community_id) and private.community_writable(community_id));

drop policy if exists "cash_transactions_delete_admin" on public.cash_transactions;
create policy "cash_transactions_delete_admin"
  on public.cash_transactions for delete to authenticated
  using (private.is_community_owner(community_id) and private.community_writable(community_id));

-- 2. Restrict cash-receipts storage to community owner
drop policy if exists "cash_receipts_select_admin" on storage.objects;
create policy "cash_receipts_select_admin"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'cash-receipts'
    and private.is_community_owner(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "cash_receipts_insert_admin" on storage.objects;
create policy "cash_receipts_insert_admin"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'cash-receipts'
    and private.is_community_owner(((storage.foldername(name))[1])::uuid)
  );

drop policy if exists "cash_receipts_delete_admin" on storage.objects;
create policy "cash_receipts_delete_admin"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'cash-receipts'
    and private.is_community_owner(((storage.foldername(name))[1])::uuid)
  );

-- 3. Restrict community settings updates to community owner (or platform admin)
drop policy if exists communities_update_admin on public.communities;
create policy communities_update_admin on public.communities
  for update to authenticated
  using (private.is_platform_admin() or (private.is_community_owner(id) and private.community_writable(id)))
  with check (private.is_platform_admin() or (private.is_community_owner(id) and private.community_writable(id)));
