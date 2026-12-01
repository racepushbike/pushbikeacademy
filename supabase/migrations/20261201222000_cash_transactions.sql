-- Cashbook transactions for community-level income and expense tracking

create table if not exists public.cash_transactions (
  id uuid primary key default gen_random_uuid(),
  community_id uuid not null references public.communities(id) on delete cascade,
  type text not null check (type in ('income', 'expense')),
  category text not null,
  amount integer not null check (amount > 0),
  transaction_date date not null default current_date,
  description text not null default '',
  receipt_path text,
  invoice_id uuid references public.invoices(id) on delete set null,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists cash_transactions_community_date_idx
  on public.cash_transactions (community_id, transaction_date desc, created_at desc);

create unique index if not exists cash_transactions_invoice_id_uidx
  on public.cash_transactions (invoice_id)
  where invoice_id is not null;

alter table public.cash_transactions enable row level security;

-- Only active community admins can view cashbook transactions
create policy "cash_transactions_select_admin"
  on public.cash_transactions
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.memberships m
      where m.community_id = cash_transactions.community_id
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  );

-- Only active community admins can insert cashbook transactions when community can write
create policy "cash_transactions_insert_admin"
  on public.cash_transactions
  for insert
  to authenticated
  with check (
    exists (
      select 1
      from public.memberships m
      where m.community_id = cash_transactions.community_id
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  );

-- Only active community admins can update cashbook transactions
create policy "cash_transactions_update_admin"
  on public.cash_transactions
  for update
  to authenticated
  using (
    exists (
      select 1
      from public.memberships m
      where m.community_id = cash_transactions.community_id
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.memberships m
      where m.community_id = cash_transactions.community_id
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  );

-- Only active community admins can delete cashbook transactions
create policy "cash_transactions_delete_admin"
  on public.cash_transactions
  for delete
  to authenticated
  using (
    exists (
      select 1
      from public.memberships m
      where m.community_id = cash_transactions.community_id
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  );

-- Private storage bucket for cashbook receipts
insert into storage.buckets (id, name, public)
values ('cash-receipts', 'cash-receipts', false)
on conflict (id) do nothing;

create policy "cash_receipts_select_admin"
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'cash-receipts'
    and exists (
      select 1
      from public.memberships m
      where m.community_id::text = (storage.foldername(name))[1]
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  );

create policy "cash_receipts_insert_admin"
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'cash-receipts'
    and exists (
      select 1
      from public.memberships m
      where m.community_id::text = (storage.foldername(name))[1]
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  );

create policy "cash_receipts_delete_admin"
  on storage.objects
  for delete
  to authenticated
  using (
    bucket_id = 'cash-receipts'
    and exists (
      select 1
      from public.memberships m
      where m.community_id::text = (storage.foldername(name))[1]
        and m.user_id = auth.uid()
        and m.role = 'admin'
    )
  );
