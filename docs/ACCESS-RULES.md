# ACCESS-RULES.md — Aturan Akses (RLS)

Dokumen ini dasar pembuatan policy RLS di migrasi 0002. Prinsip utama: **tolak dulu, izinkan seperlunya**. Tidak ada akses untuk pengguna yang belum login (anon).

Kode aksi: **R** = baca, **C** = tambah, **U** = ubah, **D** = hapus, **–** = tidak boleh.

## Peran
- **Super Admin:** ada di `platform_admins`. Akses penuh ke semua komunitas.
- **admin / coach / parent:** dari `memberships`, berlaku **per komunitas**. Satu pengguna bisa berbeda peran di komunitas berbeda.

## Fungsi bantu (dibuat di migrasi, dipakai semua policy)
- `is_platform_admin()`: apakah pengguna saat ini Super Admin.
- `is_member(community_id)` dan `has_role(community_id, role)`.
- `is_parent_of(student_id)`: `students.parent_user_id` = pengguna saat ini.
- `coaches_student(student_id)`: anak itu terdaftar di kelas yang diampu pengguna saat ini.
- `community_writable(community_id)`: status komunitas `trial` atau `active` dan `trial_ends_at` belum lewat (kecuali status `active`). Dipakai untuk semua operasi tulis.
- `link_community_member(community_id, email, role)`: admin komunitas menautkan akun yang sudah terdaftar sebagai `coach` atau `parent`; tidak dapat membuat Super Admin.
Semua fungsi ditandai `security definer` dengan `search_path` terkunci, dan tidak boleh membocorkan data.

## Aturan global
1. **Mode baca-saja:** jika komunitas `expired` atau `suspended`, semua operasi C/U/D oleh admin, coach, dan parent **ditolak**. Baca tetap boleh (kecuali `suspended`: hanya Super Admin).
2. **Template (`community_id` NULL):** boleh dibaca semua pengguna login; C/U/D hanya Super Admin.
3. Pengguna hanya melihat baris dari komunitas yang dia anggotai.
4. Penulisan selalu mewajibkan `community_writable(community_id)`.

## Matriks per tabel

| Tabel | Super Admin | admin | coach | parent |
|---|---|---|---|---|
| `profiles` | R U | R (anggota komunitasnya) | R (anggota komunitasnya) | R U (miliknya sendiri) |
| `platform_admins` | R C D | – | – | – |
| `communities` | R C U D | R U (hanya nama, logo, settings; **bukan** status/trial/plan) | R | R |
| `memberships` | R C U D | R C U D (komunitasnya; tidak boleh membuat Super Admin) | R (miliknya) | R (miliknya) |
| `levels`, `skills`, `indicators` | R C U D | R C U D (komunitasnya) | R | R |
| `students` | R C U | R C U | R U (hanya anak di kelasnya; kolom terbatas) | R (hanya anaknya) |
| `classes` | R C U D | R C U D | R (kelasnya) | R (kelas anaknya) |
| `enrollments` | R C U D | R C U D | R (kelasnya) | R (anaknya) |
| `sessions` | R C U D | R C U D | R C U (kelasnya) | R (kelas anaknya) |
| `attendances` | R C U D | R C U D | R C U (kelasnya) | R (anaknya) |
| `invoices` | R C U D | R C U D | – | R (anaknya) |
| `assessment_results` | R C U D | R C U D | R C U D (anak di kelasnya; D hanya miliknya) | R (anaknya) |
| `coach_notes` | R C U D | R C U D | R C U D (anak di kelasnya; U dan D hanya miliknya) | R (anaknya, **hanya** `visible_to_parent = true`) |
| `exercises` | R C U D | R C U D | R C U D (komunitasnya) | R |
| `exercise_recommendations` | R C U D | R C U D | R C U D (anak di kelasnya; U dan D hanya miliknya) | R (anaknya) |

## Aturan khusus
- **Orang tua** tidak pernah melihat data anak lain, daftar peserta komunitas, tagihan anak lain, atau catatan dengan `visible_to_parent = false`.
- Data peserta tidak dihapus permanen. Admin dan Super Admin menonaktifkan peserta dengan `is_active = false`.
- **Orang tua tidak boleh mengubah** apa pun selain profilnya sendiri (MVP).
- `students.parent_user_id` hanya boleh menunjuk akun dengan peran `parent` pada komunitas yang sama.
- **Coach** hanya mengakses anak yang terdaftar di kelas yang dia ampu. (Asumsi, lihat bagian konfirmasi.)
- **Pendaftar komunitas baru:** pengguna yang membuat komunitas otomatis jadi `admin` komunitas itu, lewat fungsi database khusus (bukan insert langsung ke `memberships`).
- **Pelatih dan orang tua:** akun dibuat lebih dulu lewat pendaftaran biasa, lalu admin menautkannya memakai email. MVP ini tidak mengirim undangan email.
- **Tautan RacePushbike (nanti):** `students.racepushbike_rider_id` hanya boleh diisi atas persetujuan orang tua.
- Kolom sensitif (`communities.status`, `trial_ends_at`, `plan`) hanya bisa diubah Super Admin atau fungsi sistem.

## Tes wajib (checklist kebocoran antar komunitas)
Siapkan data uji: komunitas A dan B, masing-masing punya admin, coach, parent, anak, kelas, nilai, tagihan, catatan. Satu pengguna lagi jadi parent di A dan B.
1. Admin A tidak bisa membaca/mengubah satu baris pun milik B di semua tabel.
2. Coach A tidak bisa melihat anak di kelas coach lain pada komunitas yang sama.
3. Parent A hanya melihat anaknya sendiri; anak lain di A tidak terlihat.
4. Parent tidak melihat `coach_notes` dengan `visible_to_parent = false`.
5. Parent tidak bisa melihat tagihan anak lain; coach tidak bisa melihat tagihan sama sekali.
6. Komunitas `expired`: semua penulisan ditolak, pembacaan tetap boleh. `suspended`: hanya Super Admin yang bisa membaca.
7. Admin tidak bisa mengubah `status`, `trial_ends_at`, atau `plan` komunitasnya.
8. Pengguna anon tidak bisa membaca atau menulis apa pun.
9. Pengguna yang jadi parent di A dan B: data A dan B tidak tercampur di satu tampilan, dan hanya melihat anaknya masing-masing.
10. Template bisa dibaca semua, tapi hanya Super Admin yang bisa mengubahnya; menyalin template ke komunitas menghasilkan baris dengan `community_id` komunitas itu.
11. Mencoba menyisipkan baris anak dengan `community_id` berbeda dari induknya harus gagal.

## Asumsi yang perlu dikonfirmasi
- Coach hanya melihat anak di kelasnya (bukan semua anak di klub).
- Admin boleh mengubah profil klub tapi tidak status langganan.
- Orang tua tidak bisa mengedit data anak sendiri di MVP (perubahan lewat admin).
