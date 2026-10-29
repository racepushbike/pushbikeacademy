# PRD — Pushbike Academy

## Ringkasan
Sistem web untuk mengelola akademi/klub pushbike: peserta, kelas, absensi, iuran, penilaian skill, dan progres anak yang bisa dilihat orang tua kapan saja. Satu platform dipakai banyak komunitas (multi-tenant).

## Masalah yang diselesaikan
Klub umumnya memakai grup WhatsApp, Excel, dan catatan manual: sulit menagih iuran, absensi tercecer, dan perkembangan anak tidak terdokumentasi.

## Peran
- **Super Admin** (pemilik platform): kelola komunitas, trial, template bawaan.
- **Admin komunitas:** kelola klub, pelatih, peserta, kelas, iuran, kurikulum.
- **Pelatih:** absensi, penilaian, catatan, rekomendasi latihan.
- **Orang tua:** lihat jadwal, kehadiran, tagihan, progres, dan rekomendasi latihan anaknya. Satu akun bisa punya beberapa anak dan bergabung ke beberapa komunitas.

## Model bisnis
- Komunitas baru mendapat **trial gratis 30 hari**, lalu berlangganan.
- Setelah trial habis: mode baca-saja (data tidak dihapus).
- MVP: pembayaran langganan dikonfirmasi manual oleh Super Admin.

## Prinsip produk
1. **Kurikulum custom per komunitas.** Level, skill, dan indikator diatur klub sendiri, dengan template bawaan yang bisa disalin dan diedit.
2. **Tipe indikator:** skor angka, ceklis, rubrik bertahap, angka terukur (satuan, arah bagus, kondisi tes, target). Contoh: sprint (jarak, makin jauh makin bagus), push di roller (waktu, makin lama makin bagus).
3. **Cepat di lapangan.** Absensi dan input nilai oleh pelatih harus bisa dilakukan dengan sedikit ketukan di HP.
4. **Progres real-time untuk ortu.** Status level dan grafik tren (dengan garis target) tampil begitu nilai dimasukkan. Rapor PDF adalah turunan yang bisa diunduh.
5. **Rekomendasi latihan di rumah** adalah satu arah dari pelatih ke ortu, tanpa pelacakan.

## Fitur per fase
**Fase 1: Fondasi**
- Login, komunitas, role, isolasi data antar komunitas, trial 30 hari.

**Fase 2: Operasional harian**
- Data peserta (anak dan ortu), kelas dan jadwal, pendaftaran ke kelas.
- Absensi per pertemuan.
- Iuran: tagihan, status lunas/belum (konfirmasi manual).

**Fase 3: Kurikulum dan progres**
- Kurikulum (level, skill, indikator) dan template bawaan.
- Penilaian oleh pelatih, catatan pelatih (bisa disembunyikan dari ortu).
- Halaman progres ortu: status level, grafik tren, rekor pribadi, riwayat.
- Rekomendasi latihan di rumah.
- Unduh rapor PDF.

**Ditunda (setelah MVP)**
- Pembayaran otomatis, notifikasi WhatsApp otomatis (MVP: tombol yang membuka WhatsApp dengan pesan siap kirim), pengumuman, inventori.
- Koneksi ke RacePushbike.com (rider ID, hasil lomba, daftar race). Kolom `racepushbike_rider_id` di data peserta disiapkan dari awal.

## Kriteria sukses MVP
Satu komunitas bisa: mendaftar dan mendapat trial, memasukkan peserta dan kelas, melakukan absensi, menagih iuran, menilai peserta dengan kurikulumnya sendiri, dan ortu bisa melihat progres anaknya. Tidak ada kebocoran data antar komunitas.

## Asumsi yang perlu dikonfirmasi
- Anak tidak punya login sendiri; semua akses lewat akun orang tua.
- Kategori usia dan jumlah level bersifat bebas per komunitas.
- Tampilan (UI) dirancang setelah dokumen data dan aturan selesai.
- Hosting dan deploy belum ditentukan.
