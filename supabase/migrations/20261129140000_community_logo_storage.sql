-- Public community logos; writes remain limited to an admin of that community.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-logos',
  'community-logos',
  true,
  2097152,
  array['image/webp']::text[]
)
on conflict (id) do update set
  name = excluded.name,
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists community_logos_upload_admin on storage.objects;
create policy community_logos_upload_admin
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'community-logos'
    and exists (
      select 1
      from public.communities c
      where c.id::text = (storage.foldername(name))[1]
        and private.has_role(c.id, 'admin')
        and private.community_writable(c.id)
    )
  );

drop policy if exists community_logos_delete_admin on storage.objects;
create policy community_logos_delete_admin
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'community-logos'
    and exists (
      select 1
      from public.communities c
      where c.id::text = (storage.foldername(name))[1]
        and private.has_role(c.id, 'admin')
        and private.community_writable(c.id)
    )
  );
