-- Enforce compact storage limits (512 KB ceiling: <=300 KB WebP images, <=500 KB PDFs)
-- and allow cleanup of payment-proofs on cancellation or rejection.

update storage.buckets
set
  file_size_limit = 524288,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf']::text[]
where id in ('cash-receipts', 'payment-proofs');

-- Allow registration owners to delete their own payment proof when pending or cancelled
drop policy if exists payment_proofs_delete_owner on storage.objects;
create policy payment_proofs_delete_owner on storage.objects
  for delete to authenticated using (
    bucket_id = 'payment-proofs'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (
      select 1 from public.registrations r
      where r.community_id::text = (storage.foldername(name))[1]
        and r.id::text = (storage.foldername(name))[2]
        and r.registered_by = (select auth.uid())
        and r.status in ('pending_payment'::public.registration_status, 'cancelled'::public.registration_status)
    )
  );

-- Allow active community admins to delete payment proofs in their community
drop policy if exists payment_proofs_delete_admin on storage.objects;
create policy payment_proofs_delete_admin on storage.objects
  for delete to authenticated using (
    bucket_id = 'payment-proofs'
    and exists (
      select 1 from public.registrations r
      where r.community_id::text = (storage.foldername(name))[1]
        and r.id::text = (storage.foldername(name))[2]
        and private.registration_admin(r.community_id)
    )
  );

-- Clear payment_proof_path when a registration is cancelled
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
  update public.registrations
  set status = 'cancelled'::public.registration_status,
      payment_proof_path = null
  where id = r.id;
end;
$$;
