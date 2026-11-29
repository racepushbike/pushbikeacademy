-- Add optional Rider profile fields (gender, photo, emergency contact, medical notes, plate number, bike size)
-- and private Storage bucket for student photos scoped per community.

alter table public.students
  add column if not exists gender text check (gender is null or gender in ('male', 'female', 'other', 'undisclosed')),
  add column if not exists photo_path text,
  add column if not exists emergency_contact_name text,
  add column if not exists emergency_contact_phone text,
  add column if not exists medical_notes text,
  add column if not exists plate_number text,
  add column if not exists bike_size text;

comment on column public.students.photo_path is 'Path in private student-photos bucket: {community_id}/{student_id}/{filename}.webp';
comment on column public.students.plate_number is 'Optional Rider number plate for training/events.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-photos',
  'student-photos',
  false,
  2097152,
  array['image/webp']::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = false,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists student_photos_upload_admin on storage.objects;
create policy student_photos_upload_admin
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'student-photos'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (
      select 1
      from public.students s
      where s.community_id::text = (storage.foldername(name))[1]
        and s.id::text = (storage.foldername(name))[2]
        and private.has_role(s.community_id, 'admin')
        and private.community_writable(s.community_id)
    )
  );

drop policy if exists student_photos_update_admin on storage.objects;
create policy student_photos_update_admin
  on storage.objects for update to authenticated
  using (
    bucket_id = 'student-photos'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (
      select 1
      from public.students s
      where s.community_id::text = (storage.foldername(name))[1]
        and s.id::text = (storage.foldername(name))[2]
        and private.has_role(s.community_id, 'admin')
        and private.community_writable(s.community_id)
    )
  )
  with check (
    bucket_id = 'student-photos'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (
      select 1
      from public.students s
      where s.community_id::text = (storage.foldername(name))[1]
        and s.id::text = (storage.foldername(name))[2]
        and private.has_role(s.community_id, 'admin')
        and private.community_writable(s.community_id)
    )
  );

drop policy if exists student_photos_delete_admin on storage.objects;
create policy student_photos_delete_admin
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'student-photos'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (
      select 1
      from public.students s
      where s.community_id::text = (storage.foldername(name))[1]
        and s.id::text = (storage.foldername(name))[2]
        and private.has_role(s.community_id, 'admin')
        and private.community_writable(s.community_id)
    )
  );

drop policy if exists student_photos_read_member on storage.objects;
create policy student_photos_read_member
  on storage.objects for select to authenticated
  using (
    bucket_id = 'student-photos'
    and pg_catalog.cardinality(storage.foldername(name)) = 2
    and exists (
      select 1
      from public.students s
      where s.community_id::text = (storage.foldername(name))[1]
        and s.id::text = (storage.foldername(name))[2]
        and (
          private.has_role(s.community_id, 'admin')
          or private.has_role(s.community_id, 'coach')
          or s.parent_user_id = (select auth.uid())
        )
    )
  );
