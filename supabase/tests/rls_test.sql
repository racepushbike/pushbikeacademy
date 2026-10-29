begin;

select plan(24);

insert into auth.users (id, email, aud, role, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
values
  ('10000000-0000-0000-0000-000000000001', 'admin-a@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000002', 'coach-a@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000003', 'parent-a@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000004', 'admin-b@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000005', 'coach-b@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000006', 'parent-b@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000007', 'parent-ab@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000008', 'coach-a2@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000009', 'creator@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now()),
  ('10000000-0000-0000-0000-000000000010', 'coach-new@test.invalid', 'authenticated', 'authenticated', '', now(), '{}'::jsonb, '{}'::jsonb, now(), now());

insert into public.communities (id, name, slug)
values
  ('20000000-0000-0000-0000-000000000001', 'Komunitas A', 'komunitas-a'),
  ('20000000-0000-0000-0000-000000000002', 'Komunitas B', 'komunitas-b');

insert into public.memberships (community_id, user_id, role)
values
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'admin'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'coach'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'parent'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000007', 'parent'),
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000008', 'coach'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000004', 'admin'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', 'coach'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000006', 'parent'),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000007', 'parent');

insert into public.platform_admins (user_id)
values ('10000000-0000-0000-0000-000000000009');

insert into public.classes (id, community_id, coach_user_id, name)
values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Kelas A1'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000008', 'Kelas A2'),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', 'Kelas B');

insert into public.students (id, community_id, parent_user_id, name)
values
  ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000003', 'Peserta A1'),
  ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000007', 'Peserta A2'),
  ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000007', 'Peserta B');

insert into public.enrollments (community_id, student_id, class_id)
values
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001'),
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002'),
  ('20000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003');

insert into public.invoices (community_id, student_id, title, amount)
values
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'Iuran A1', 100000),
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', 'Iuran A2', 100000),
  ('20000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000003', 'Iuran B', 100000);

insert into public.coach_notes (community_id, student_id, author_id, body, visible_to_parent)
values
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Catatan terlihat', true),
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', 'Catatan internal', false),
  ('20000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000008', 'Catatan anak lain', true);

select ok(
  (select count(*) = 17 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace where n.nspname = 'public' and c.relkind = 'r' and c.relrowsecurity),
  'RLS aktif pada semua 17 tabel public'
);
select ok(not pg_catalog.has_table_privilege('anon', 'public.students', 'SELECT'), 'Pengguna anon tidak mendapat akses tabel');
select ok(not pg_catalog.has_table_privilege('authenticated', 'public.students', 'DELETE'), 'Peserta tidak dapat dihapus permanen');

set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select is(
  public.link_community_member('20000000-0000-0000-0000-000000000001', 'coach-new@test.invalid', 'coach')::text,
  '10000000-0000-0000-0000-000000000010',
  'Admin menautkan akun terdaftar sebagai pelatih komunitasnya'
);
select is((select count(*) from public.memberships where community_id = '20000000-0000-0000-0000-000000000001' and user_id = '10000000-0000-0000-0000-000000000010' and role = 'coach'), 1::bigint, 'Akun tertaut mendapat peran pelatih');
do $$
begin
  begin
    perform public.link_community_member('20000000-0000-0000-0000-000000000001', 'coach-new@test.invalid', 'admin');
    raise exception 'Community admins must not grant the admin role through member linking.';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
select pass('RPC penautan tidak dapat membuat admin komunitas');
do $$
begin
  begin
    update public.communities set status = 'active'
    where id = '20000000-0000-0000-0000-000000000001';
    raise exception 'A community admin must not change subscription fields.';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
select pass('Admin komunitas tidak dapat mengubah status langganan');
select is((select count(*) from public.students), 2::bigint, 'Admin A hanya membaca peserta komunitas A');

select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select is((select count(*) from public.students), 1::bigint, 'Coach hanya membaca peserta di kelasnya');
select is((select count(*) from public.invoices), 0::bigint, 'Coach tidak membaca tagihan');
do $$
begin
  begin
    update public.students set birth_date = date '2020-01-01'
    where id = '40000000-0000-0000-0000-000000000001';
    raise exception 'A coach must not change sensitive student fields.';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
select pass('Coach tidak dapat mengubah data sensitif peserta');

select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select is((select count(*) from public.students), 1::bigint, 'Orang tua hanya membaca anaknya');
update public.students set name = 'Nama diubah orang tua'
where id = '40000000-0000-0000-0000-000000000001';
select is((select name from public.students where id = '40000000-0000-0000-0000-000000000001'), 'Peserta A1', 'Orang tua tidak dapat mengubah data anak');
select is((select count(*) from public.invoices), 1::bigint, 'Orang tua hanya membaca tagihan anaknya');
select is((select count(*) from public.coach_notes), 1::bigint, 'Orang tua hanya membaca catatan yang terlihat');

select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000007', true);
select is((select count(*) from public.students), 2::bigint, 'Akun orang tua lintas komunitas hanya melihat anaknya di masing-masing komunitas');

reset role;
select pg_catalog.set_config('request.jwt.claim.sub', '', true);
update public.communities set status = 'expired' where id = '20000000-0000-0000-0000-000000000001';
update public.communities set status = 'suspended' where id = '20000000-0000-0000-0000-000000000002';

set local role authenticated;
select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
update public.invoices set status = 'paid' where title = 'Iuran A1';
select is((select status::text from public.invoices where title = 'Iuran A1'), 'unpaid', 'Komunitas expired menolak perubahan');

select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000004', true);
do $$
begin
  begin
    perform public.link_community_member('20000000-0000-0000-0000-000000000001', 'coach-new@test.invalid', 'coach');
    raise exception 'A community admin must not link members to a different community.';
  exception when insufficient_privilege then
    null;
  end;
end;
$$;
select pass('Admin komunitas B tidak dapat menautkan anggota ke komunitas A');
select is((select count(*) from public.communities), 0::bigint, 'Komunitas suspended tidak terlihat bagi anggota');

select pg_catalog.set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000009', true);
select ok(public.create_community('Komunitas Uji', 'komunitas-uji') is not null, 'RPC membuat komunitas');
select is((select count(*) from public.memberships m join public.communities c on c.id = m.community_id where c.slug = 'komunitas-uji' and m.user_id = (select auth.uid()) and m.role = 'admin'), 1::bigint, 'Pembuat otomatis menjadi admin');
select is((select trial_ends_at - trial_started_at from public.communities where slug = 'komunitas-uji'), interval '30 days', 'Trial dimulai 30 hari');

reset role;
do $$
begin
  begin
    insert into public.students (community_id, parent_user_id, name)
    values (
      '20000000-0000-0000-0000-000000000001',
      '10000000-0000-0000-0000-000000000006',
      'Peserta tanpa tautan sah'
    );
    raise exception 'A parent from another community must not be linked to this student.';
  exception when check_violation then
    null;
  end;
end;
$$;
select pass('Akun orang tua harus menjadi anggota komunitas yang sama');
do $$
begin
  begin
    insert into public.enrollments (community_id, student_id, class_id)
    values (
      '20000000-0000-0000-0000-000000000001',
      '40000000-0000-0000-0000-000000000001',
      '30000000-0000-0000-0000-000000000003'
    );
    raise exception 'Tenant integrity trigger did not reject a cross-community enrollment.';
  exception when check_violation then
    null;
  end;
end;
$$;
select pass('Relasi lintas komunitas ditolak');

select * from finish();
rollback;
