# AGENTS.md — Pushbike Academy

Sistem web manajemen akademi pushbike untuk banyak komunitas (multi-tenant).
Pemilik produk bukan programmer: jelaskan hasil kerja dengan bahasa sederhana.

## Stack
- Next.js (App Router, TypeScript), Tailwind CSS, shadcn/ui
- Supabase: Postgres, Auth, Storage (paket `@supabase/ssr` untuk auth di Next.js)
- Migrasi database: Supabase CLI, folder `supabase/migrations/`
- Mobile-first, dibuat sebagai PWA. Pelatih memakai HP di lapangan dengan sinyal tidak stabil.

## Bahasa
- Tampilan (UI) dan pesan untuk pengguna: Bahasa Indonesia.
- Kode, nama tabel, kolom, dan variabel: bahasa Inggris.

## Dokumen (di folder /docs)
Baca dokumen yang relevan SEBELUM mengerjakan tugas:
- `docs/PRD.md`: tujuan produk, peran, fitur per fase
- `docs/DATABASE.md`: skema dan kamus data
- `docs/ACCESS-RULES.md`: aturan akses (RLS) per peran
- `docs/BUSINESS-RULES.md`: aturan bisnis (trial, level, indikator)
Jika dokumen belum ada atau bertentangan dengan tugas, berhenti dan tanyakan.

## Aturan wajib
1. **Isolasi komunitas.** Setiap tabel data klub punya `community_id` atau terhubung ke tabel yang punya. RLS WAJIB aktif di semua tabel schema `public`. Jangan pernah menonaktifkan RLS. Data satu komunitas tidak boleh terlihat oleh komunitas lain.
2. **Perubahan database hanya lewat migrasi** di `supabase/migrations/`. Jangan ubah skema lewat dashboard. Jangan ubah skema tanpa konfirmasi.
3. **Rahasia.** Service role key tidak boleh ada di kode client. Semua secret lewat environment variable, jangan di-commit.
4. **Data anak itu sensitif.** Simpan seperlunya, jangan tulis data pribadi ke log.
5. **Kurikulum dan indikator adalah data, bukan hardcode.** Level, skill, indikator, satuan, dan target diatur tiap komunitas. Arah "bagus" (makin besar atau makin kecil) adalah pengaturan indikator, jangan disimpulkan dari satuannya.
6. **Kerjakan hanya yang diminta.** Jangan menambah fitur di luar tugas dan jangan merombak kode yang tidak terkait.

## Cara kerja
- Untuk tugas yang bukan perubahan kecil: tulis rencana singkat dulu dan tunggu persetujuan.
- Setelah selesai, jalankan lint, typecheck, dan tes, lalu laporkan hasilnya.
- Laporan akhir berisi: apa yang dibuat, cara mengeceknya secara manual di browser, dan apa yang belum selesai atau diasumsikan.
- Commit kecil dan sering, dengan pesan yang jelas.
- Setelah satu fase selesai, perbarui dokumen di `/docs` agar sesuai kenyataan.

## Perintah
(Diisi setelah Fase 0: install, dev, build, lint, test, migrasi.)
