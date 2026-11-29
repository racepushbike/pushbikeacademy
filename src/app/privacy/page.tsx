import type { Metadata } from "next";
import { LegalPageShell, type LegalSection } from "@/components/legal-page-shell";

export const metadata: Metadata = {
  title: "Kebijakan Privasi | Pushbike Academy Indonesia",
  description:
    "Kebijakan Privasi Pushbike Academy Indonesia (part of racepushbike.com) mengenai pengumpulan, perlindungan, isolasi akses, dan pengelolaan data pengguna serta Rider anak.",
};

const privacySections: readonly LegalSection[] = [
  {
    id: "ruang-lingkup",
    title: "Ruang Lingkup dan Identitas Pengelola",
    paragraphs: [
      "Kebijakan Privasi ini berlaku bagi platform Pushbike Academy Indonesia, layanan manajemen akademi dan komunitas pushbike yang merupakan bagian dari ekosistem dan dikelola di bawah identitas resmi racepushbike.com.",
      "Platform ini digunakan oleh pengurus atau admin komunitas, coach di lapangan, serta orang tua atau wali Rider. Karena layanan ini memuat data anak di bawah umur, kami menerapkan prinsip minimalisasi data (menyimpan data seperlunya sesuai kebutuhan operasional akademi) dan tidak menuliskan data pribadi ke dalam log teknis aplikasi.",
    ],
  },
  {
    id: "data-yang-dikumpulkan",
    title: "Data yang Kami Kumpulkan",
    paragraphs: [
      "Kami hanya mengumpulkan data yang Anda berikan secara langsung saat membuat akun, mengelola komunitas, mendaftarkan anak, atau mencatat kegiatan latihan di dalam platform:",
    ],
    bullets: [
      {
        label: "Data Akun dan Profil Pengguna",
        text: "Nama lengkap, alamat email, nomor WhatsApp atau telepon, serta informasi dasar autentikasi (termasuk nama dan email dari akun Google apabila Anda memilih opsi masuk dengan Google).",
      },
      {
        label: "Data Komunitas dan Akademi",
        text: "Nama komunitas, tautan identifikasi (slug), logo komunitas (format WebP), nomor WhatsApp kontak komunitas, lokasi latihan, pengaturan paket langganan, dan status masa uji coba atau arsip.",
      },
      {
        label: "Data Profil Anak (Rider) dan Kesehatan",
        text: "Nama lengkap anak, tanggal lahir, jenis kelamin (opsional), level kurikulum saat ini, informasi kontak darurat (nama dan nomor telepon), serta catatan medis relevan yang diisi oleh orang tua/wali demi keselamatan saat latihan.",
      },
      {
        label: "Data Operasional Akademi",
        text: "Pendaftaran kelas reguler atau Free Trial beserta bukti persetujuan orang tua, jadwal dan daftar kelas, absensi per pertemuan, hasil penilaian indikator kurikulum, catatan coach, rekomendasi latihan di rumah, riwayat hasil lomba, pengumuman komunitas, serta catatan tagihan iuran dan bukti pembayaran.",
      },
      {
        label: "Cookie Teknis Autentikasi",
        text: "Cookie sesi autentikasi yang diperlukan agar pengguna tetap masuk secara aman saat mengakses halaman komunitas. Platform ini tidak menggunakan cookie pelacakan iklan pihak ketiga.",
      },
    ],
  },
  {
    id: "privasi-anak",
    title: "Perlindungan Khusus Data Anak (Rider)",
    paragraphs: [
      "Perlindungan privasi anak merupakan bagian inti dari desain Pushbike Academy Indonesia:",
    ],
    bullets: [
      {
        label: "Anak Tidak Memiliki Akun Login",
        text: "Rider anak tidak memiliki akun maupun kata sandi sendiri. Seluruh pengelolaan profil anak, informasi kesehatan, pendaftaran kelas, dan pemantauan rapor dilakukan melalui akun orang tua atau wali yang sah.",
      },
      {
        label: "Persetujuan Pendaftaran Kelas",
        text: "Saat orang tua mendaftarkan anak ke kelas reguler atau sesi Free Trial, sistem menyimpan salinan persetujuan terkait keikutsertaan kegiatan latihan, pemahaman risiko cedera olahraga, kebenaran kontak darurat dan catatan medis, serta izin dokumentasi komunitas.",
      },
      {
        label: "Tautan ke Ekosistem racepushbike.com",
        text: "Penautan identitas Rider dengan layanan racepushbike.com (misalnya sinkronisasi ID Rider dan hasil perlombaan) hanya dilakukan atas persetujuan orang tua atau wali.",
      },
    ],
    note: "Orang tua atau wali bertanggung jawab memastikan kontak darurat dan catatan medis anak selalu akurat sebelum anak mengikuti sesi latihan.",
  },
  {
    id: "isolasi-dan-pembatasan-akses",
    title: "Isolasi Komunitas dan Pembatasan Akses",
    paragraphs: [
      "Setiap komunitas atau akademi berjalan di dalam ruang data yang terpisah (multi-tenant) dan dilindungi oleh kebijakan keamanan di tingkat database:",
    ],
    bullets: [
      {
        label: "Isolasi Antar Komunitas",
        text: "Admin, coach, dan orang tua di suatu komunitas tidak pernah dapat melihat atau mengubah data milik komunitas lain.",
      },
      {
        label: "Akses Orang Tua / Wali",
        text: "Orang tua hanya dapat melihat data anak miliknya sendiri, jadwal kelas anak, kehadiran, tagihan iuran anak, rekomendasi latihan, rapor progres, dan catatan coach yang ditandai terlihat untuk orang tua. Catatan internal tim pelatih disembunyikan dari orang tua.",
      },
      {
        label: "Akses Coach",
        text: "Coach hanya dapat mengakses data Rider yang terdaftar pada kelas yang diampunya untuk absensi, penilaian skill, catatan latihan, dan hasil lomba. Coach tidak memiliki akses ke tagihan iuran komunitas.",
      },
      {
        label: "Akses Admin Komunitas dan Pengelola Platform",
        text: "Admin komunitas mengelola data operasional dalam komunitasnya sendiri. Pengelola platform (Super Admin) di bawah racepushbike.com hanya mengakses data platform yang diperlukan untuk dukungan teknis, pengelolaan template kurikulum bawaan, konfirmasi paket langganan, dan pemulihan komunitas yang diarsipkan.",
      },
    ],
  },
  {
    id: "penyimpanan-dan-pihak-ketiga",
    title: "Penyimpanan Data dan Layanan Pihak Ketiga",
    paragraphs: [
      "Data aplikasi dikelola melalui infrastruktur cloud database, autentikasi, dan penyimpanan berkas oleh Supabase dengan koneksi terenkripsi (HTTPS). Kami juga mendukung layanan Google Sign-In bagi pengguna yang memilih masuk menggunakan akun Google.",
    ],
    bullets: [
      {
        label: "Penyimpanan Privat Bukti Pembayaran",
        text: "Bukti pembayaran pendaftaran kelas yang diunggah orang tua disimpan pada ruang penyimpanan privat dan hanya dapat diakses oleh orang tua pengunggah serta admin komunitas terkait.",
      },
      {
        label: "Logo Komunitas Publik",
        text: "Logo komunitas yang diunggah admin komunitas disimpan pada ruang penyimpanan publik agar dapat ditampilkan pada halaman komunitas dan pendaftaran.",
      },
      {
        label: "Tidak Ada Penjualan Data",
        text: "Kami tidak pernah menjual, menyewakan, atau membagikan data pribadi pengguna maupun data anak kepada pihak ketiga untuk tujuan iklan atau pemasaran.",
      },
    ],
  },
  {
    id: "retensi-dan-hak-pengguna",
    title: "Retensi Data dan Hak Pengguna",
    paragraphs: [
      "Kami menyimpan data Anda selama akun atau komunitas masih aktif digunakan serta selama diperlukan untuk menjaga kelengkapan riwayat latihan:",
    ],
    bullets: [
      {
        label: "Masa Trial Berakhir dan Arsip Komunitas",
        text: "Apabila masa uji coba 30 hari berakhir tanpa langganan aktif, komunitas beralih ke mode baca-saja tanpa menghapus data. Apabila komunitas diarsipkan, anggota kehilangan akses namun data tetap disimpan dan hanya dapat dipulihkan oleh pengelola platform.",
      },
      {
        label: "Penonaktifan Rider",
        text: "Untuk menjaga keutuhan riwayat absensi, nilai, dan iuran, data Rider yang berhenti di suatu komunitas dinonaktifkan (bukan dihapus mendadak), sementara orang tua tetap dapat mengarsipkan profil anak yang dikelolanya.",
      },
      {
        label: "Hak Akses, Koreksi, dan Penghapusan",
        text: "Anda dapat meninjau dan memperbarui profil akun, nomor WhatsApp, profil anak, kontak darurat, dan catatan medis melalui menu akun Anda. Untuk pencabutan keanggotaan komunitas atau permintaan penghapusan data lebih lanjut, hubungi admin komunitas terkait atau pengelola resmi melalui racepushbike.com.",
      },
    ],
  },
  {
    id: "identitas-dan-kontak",
    title: "Pembaruan Kebijakan, Identitas, dan Kontak Resmi",
    paragraphs: [
      "Kebijakan Privasi ini dapat diperbarui sewaktu-waktu seiring pengembangan fitur platform atau penyesuaian ketentuan hukum yang berlaku. Tanggal pembaruan terbaru akan selalu tertera di bagian atas halaman ini.",
      "Pushbike Academy Indonesia adalah bagian dari racepushbike.com. Untuk pertanyaan mengenai operasional anak atau iuran di klub tertentu, silakan hubungi Admin Komunitas tempat anak Anda bergabung. Untuk pertanyaan privasi akun, permintaan penghapusan data di tingkat platform, atau komunikasi resmi pengelola, silakan kunjungi dan hubungi kami melalui racepushbike.com.",
    ],
    links: [
      {
        label: "Kunjungi racepushbike.com",
        href: "https://racepushbike.com",
        external: true,
      },
    ],
  },
];

export default function PrivacyPolicyPage() {
  return (
    <LegalPageShell
      currentPath="/privacy"
      description="Bagaimana Pushbike Academy Indonesia (part of racepushbike.com) mengumpulkan, membatasi akses, dan menjaga privasi data pengurus akademi, coach, orang tua, serta Rider anak."
      eyebrow="Privasi & Perlindungan Data"
      lastUpdated="30 November 2026"
      sections={privacySections}
      title="Kebijakan Privasi"
    />
  );
}
