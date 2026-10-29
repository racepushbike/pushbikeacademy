-- Original starter template synthesized from public balance-bike and pushbike coaching guidance.
-- Levels are skill-based. Review and adapt them to each community's track, equipment, and coaching practice.

do $seed$
begin
  if not exists (select 1 from public.levels where community_id is null and name = 'Fondasi Aman') then
    insert into public.levels (id, community_id, name, sort_order, pass_rule)
    values ('a1010000-0000-4000-8000-000000000001'::uuid, null, 'Fondasi Aman', 10, '{"type":"all_indicators"}'::jsonb);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000001'::uuid, null, 'a1010000-0000-4000-8000-000000000001'::uuid, 'Perlengkapan dan area latihan', 10);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000001'::uuid, null, 'a1020000-0000-4000-8000-000000000001'::uuid, 'Menggunakan helm yang pas dan terpasang kuat', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000002'::uuid, null, 'a1020000-0000-4000-8000-000000000001'::uuid, 'Menggunakan sepatu tertutup dan pelindung sesuai aturan komunitas', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 20),
      ('a1030000-0000-4000-8000-000000000003'::uuid, null, 'a1020000-0000-4000-8000-000000000001'::uuid, 'Mengenali area latihan yang aman sebelum mulai bergerak', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 30);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000002'::uuid, null, 'a1010000-0000-4000-8000-000000000001'::uuid, 'Siap dengan pushbike', 20);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000004'::uuid, null, 'a1020000-0000-4000-8000-000000000002'::uuid, 'Naik dan turun pushbike dengan aman', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000005'::uuid, null, 'a1020000-0000-4000-8000-000000000002'::uuid, 'Memegang setang dengan dua tangan dalam posisi siap', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000003'::uuid, null, 'a1010000-0000-4000-8000-000000000001'::uuid, 'Dorong dan berhenti', 30);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000006'::uuid, null, 'a1020000-0000-4000-8000-000000000003'::uuid, 'Mendorong pushbike lurus sambil melihat ke depan', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000007'::uuid, null, 'a1020000-0000-4000-8000-000000000003'::uuid, 'Berhenti terkendali dengan kaki atau rem sesuai tipe pushbike', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
  end if;
  if not exists (select 1 from public.levels where community_id is null and name = 'Seimbang dan Meluncur') then
    insert into public.levels (id, community_id, name, sort_order, pass_rule)
    values ('a1010000-0000-4000-8000-000000000002'::uuid, null, 'Seimbang dan Meluncur', 20, '{"type":"all_indicators"}'::jsonb);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000004'::uuid, null, 'a1010000-0000-4000-8000-000000000002'::uuid, 'Keseimbangan dan luncur', 10);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000008'::uuid, null, 'a1020000-0000-4000-8000-000000000004'::uuid, 'Mengangkat kedua kaki sesaat setelah mendapat dorongan', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000009'::uuid, null, 'a1020000-0000-4000-8000-000000000004'::uuid, 'Menjaga arah pushbike tetap lurus saat meluncur', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000005'::uuid, null, 'a1010000-0000-4000-8000-000000000002'::uuid, 'Arah dan kecepatan', 20);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000010'::uuid, null, 'a1020000-0000-4000-8000-000000000005'::uuid, 'Mengikuti lintasan lebar dengan perubahan arah sederhana', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000011'::uuid, null, 'a1020000-0000-4000-8000-000000000005'::uuid, 'Mengubah kecepatan sesuai aba-aba pelatih', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000006'::uuid, null, 'a1010000-0000-4000-8000-000000000002'::uuid, 'Kesadaran ruang', 30);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000012'::uuid, null, 'a1020000-0000-4000-8000-000000000006'::uuid, 'Melihat jalur di depan dan mengenali hambatan', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000013'::uuid, null, 'a1020000-0000-4000-8000-000000000006'::uuid, 'Menjaga jarak aman dari Rider lain', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 20);
  end if;
  if not exists (select 1 from public.levels where community_id is null and name = 'Kendali Lintasan') then
    insert into public.levels (id, community_id, name, sort_order, pass_rule)
    values ('a1010000-0000-4000-8000-000000000003'::uuid, null, 'Kendali Lintasan', 30, '{"type":"all_indicators"}'::jsonb);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000007'::uuid, null, 'a1010000-0000-4000-8000-000000000003'::uuid, 'Akselerasi terkendali', 10);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000014'::uuid, null, 'a1020000-0000-4000-8000-000000000007'::uuid, 'Memulai sprint dari posisi siap tanpa kehilangan arah', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000015'::uuid, null, 'a1020000-0000-4000-8000-000000000007'::uuid, 'Menambah kecepatan dengan dorongan berulang sambil menjaga kontrol', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000008'::uuid, null, 'a1010000-0000-4000-8000-000000000003'::uuid, 'Tikungan', 20);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000016'::uuid, null, 'a1020000-0000-4000-8000-000000000008'::uuid, 'Mengurangi kecepatan sebelum tikungan', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000017'::uuid, null, 'a1020000-0000-4000-8000-000000000008'::uuid, 'Mengikuti garis tikungan sesuai arahan pelatih', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000009'::uuid, null, 'a1010000-0000-4000-8000-000000000003'::uuid, 'Rangkaian lintasan', 30);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000018'::uuid, null, 'a1020000-0000-4000-8000-000000000009'::uuid, 'Menyelesaikan lintasan dengan perubahan arah secara terkendali', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000019'::uuid, null, 'a1020000-0000-4000-8000-000000000009'::uuid, 'Menjaga jarak dan memberi ruang saat berlatih berkelompok', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 20);
  end if;
  if not exists (select 1 from public.levels where community_id is null and name = 'Simulasi Balap') then
    insert into public.levels (id, community_id, name, sort_order, pass_rule)
    values ('a1010000-0000-4000-8000-000000000004'::uuid, null, 'Simulasi Balap', 40, '{"type":"all_indicators"}'::jsonb);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000010'::uuid, null, 'a1010000-0000-4000-8000-000000000004'::uuid, 'Start balap', 10);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000020'::uuid, null, 'a1020000-0000-4000-8000-000000000010'::uuid, 'Merespons aba-aba start dari garis atau gate dengan terkendali', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000021'::uuid, null, 'a1020000-0000-4000-8000-000000000010'::uuid, 'Menjaga arah pushbike lurus setelah start', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000011'::uuid, null, 'a1010000-0000-4000-8000-000000000004'::uuid, 'Strategi lintasan', 20);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000022'::uuid, null, 'a1020000-0000-4000-8000-000000000011'::uuid, 'Memilih garis tikungan sesuai arahan pelatih', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000023'::uuid, null, 'a1020000-0000-4000-8000-000000000011'::uuid, 'Menyelesaikan rangkaian start, sprint, tikungan, dan finish', 'rubric', null, 'higher_better', 3, '{"levels":["Perlu bimbingan","Mulai mandiri","Cukup konsisten","Mandiri konsisten"]}'::jsonb, 20);
    insert into public.skills (id, community_id, level_id, name, sort_order)
    values ('a1020000-0000-4000-8000-000000000012'::uuid, null, 'a1010000-0000-4000-8000-000000000004'::uuid, 'Sportivitas dan aturan', 30);
    insert into public.indicators (id, community_id, skill_id, name, type, unit, direction, target, config, sort_order)
    values
      ('a1030000-0000-4000-8000-000000000024'::uuid, null, 'a1020000-0000-4000-8000-000000000012'::uuid, 'Menunggu giliran, mengikuti aba-aba, dan berhenti setelah garis finish', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 10),
      ('a1030000-0000-4000-8000-000000000025'::uuid, null, 'a1020000-0000-4000-8000-000000000012'::uuid, 'Menjaga jarak, memberi ruang, dan menerima hasil simulasi dengan sportif', 'checklist', null, 'higher_better', 1, '{}'::jsonb, 20);
  end if;
end;
$seed$;
