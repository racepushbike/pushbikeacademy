import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowDown,
  ArrowRight,
  Bike,
  CalendarCheck2,
  ChartNoAxesCombined,
  Check,
  ClipboardList,
  Heart,
  Layers3,
  Menu,
  ShieldCheck,
  UsersRound,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Pushbike Academy Indonesia | Catat latihan Rider",
  description:
    "Tempat bagi komunitas pushbike Indonesia untuk mengatur latihan, mencatat kemampuan Rider, dan berbagi kabar dengan orang tua.",
};

const features = [
  {
    icon: UsersRound,
    title: "Data Rider dan keluarga",
    description:
      "Simpan data Rider dan orang tua di halaman komunitas, bukan tersebar di chat.",
    color: "coral",
  },
  {
    icon: CalendarCheck2,
    title: "Kelas dan kehadiran",
    description:
      "Atur kelas, jadwal, pendaftaran Rider, dan catat absensi setiap pertemuan.",
    color: "blue",
  },
  {
    icon: ClipboardList,
    title: "Tagihan dan iuran komunitas",
    description:
      "Buat tagihan per Rider dan tandai lunas setelah pembayaran diterima.",
    color: "yellow",
  },
  {
    icon: Layers3,
    title: "Kurikulum milik komunitas",
    description:
      "Susun level, skill, dan indikator sendiri, atau mulai dari template yang tersedia.",
    color: "green",
  },
  {
    icon: ChartNoAxesCombined,
    title: "Nilai latihan mudah dilihat",
    description:
      "Pelatih mencatat nilai latihan. Orang tua dapat melihat catatan dan riwayat Rider.",
    color: "purple",
  },
  {
    icon: Heart,
    title: "Latihan berlanjut di rumah",
    description:
      "Bagikan catatan dan saran latihan dari pelatih kepada orang tua.",
    color: "pink",
  },
];

const steps = [
  ["01", "Buat akun komunitas", "Daftar, lalu isi nama komunitas dan alamatnya."],
  ["02", "Catat kegiatan", "Masukkan Rider, atur jadwal kelas, lalu isi absen setelah latihan."],
  ["03", "Bagikan hasil latihan", "Catat kemampuan Rider dan tunjukkan riwayatnya kepada orang tua."],
];

export default function Home() {
  return (
    <main className="overflow-hidden bg-[#fbfaf7] text-[#17211e]">
      <header className="relative z-20 mx-auto flex max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-3" aria-label="Pushbike Academy Indonesia beranda">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-[#e76245] text-white shadow-sm">
            <Bike size={23} strokeWidth={2.4} />
          </span>
          <span className="flex flex-col leading-none">
          <span className="flex flex-col leading-none">
            <span className="text-sm font-extrabold tracking-tight sm:text-base">PUSHBIKE<span className="text-[#e76245]">ACADEMY</span></span>
            <span className="mt-1 text-[8px] font-bold tracking-[.24em] text-[#64716b]">INDONESIA</span>
          </span>
            <span className="mt-1 text-[8px] font-bold tracking-[.24em] text-[#64716b]">INDONESIA</span>
          </span>
        </Link>
        <nav className="hidden items-center gap-8 text-sm font-semibold text-[#64716b] md:flex" aria-label="Navigasi utama">
          <a href="#fitur" className="transition hover:text-[#17211e]">Fitur</a>
          <a href="#cara-kerja" className="transition hover:text-[#17211e]">Cara kerja</a>
          <a href="#untuk-siapa" className="transition hover:text-[#17211e]">Untuk siapa</a>
        </nav>
        <div className="hidden items-center gap-2 sm:gap-3 md:flex">
          <Link href="/login" className="whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold text-[#46534d] transition hover:bg-white sm:px-4">Masuk</Link>
          <Link href="/register" className="whitespace-nowrap rounded-xl bg-[#e76245] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#d65337] sm:px-5">Coba gratis</Link>
        </div>
        <details className="relative md:hidden">
          <summary aria-label="Buka menu" className="flex size-11 cursor-pointer list-none items-center justify-center rounded-xl border border-[#e1e6df] bg-white text-[#34413b] [&::-webkit-details-marker]:hidden">
            <Menu aria-hidden="true" size={20} />
          </summary>
          <div className="absolute right-0 top-13 z-30 flex w-48 flex-col gap-1 rounded-2xl border border-[#e9ede6] bg-white p-2 shadow-xl">
            <Link href="/login" className="rounded-xl px-4 py-3 text-sm font-bold text-[#46534d] hover:bg-[#f5f6f2]">Masuk</Link>
            <Link href="/register" className="whitespace-nowrap rounded-xl bg-[#e76245] px-4 py-3 text-sm font-bold text-white hover:bg-[#d65337]">Coba gratis</Link>
          </div>
        </details>
      </header>

      <section className="relative mx-auto grid max-w-7xl items-center gap-10 px-5 pb-16 pt-8 sm:px-8 sm:pb-20 sm:pt-12 lg:grid-cols-[1.04fr_.96fr] lg:gap-12 lg:px-12 lg:pb-16 lg:pt-10">
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#dbe7da] bg-white/80 px-3.5 py-2 text-xs font-bold text-[#476b4c] shadow-sm sm:text-sm">
            <span className="size-2 rounded-full bg-[#72a86f]" />
            Untuk komunitas pushbike di seluruh Indonesia
          </div>
          <h1 className="mt-5 max-w-2xl text-[2.75rem] font-black leading-[1.08] tracking-[-0.035em] sm:text-6xl lg:text-[4.2rem]">
            Dampingi Rider belajar pushbike,<br className="hidden sm:block" />
            <span className="text-[#e76245]">latihan demi latihan.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-7 text-[#64716b] sm:text-lg sm:leading-8">
            Pengurus ngatur kelas dan iuran. Pelatih nyatet latihan, orang tua ikut lihat kemampuan Rider. Semua dari satu tempat yang bisa dipakai komunitas pushbike di seluruh Indonesia.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link href="/register" className="inline-flex h-12 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#e76245] px-6 text-sm font-bold text-white shadow-[0_10px_24px_-12px_#bd4934] transition hover:-translate-y-0.5 hover:bg-[#d65337]">
              Coba gratis <ArrowRight size={17} />
            </Link>
            <a href="#fitur" className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-[#d9ded8] bg-white px-6 text-sm font-bold text-[#34413b] transition hover:border-[#aab9aa]">
              Kenali fiturnya <ArrowDown size={16} />
            </a>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm font-medium text-[#64716b]">
            <span className="inline-flex items-center gap-2"><Check size={16} className="text-[#57945c]" /> Gratis 30 hari</span>
            <span className="inline-flex items-center gap-2"><Check size={16} className="text-[#57945c]" /> Data Rider dan absen tersimpan bersama</span>
          </div>
        </div>

        <div className="relative mx-auto w-full max-w-[590px] lg:ml-auto">
          <div className="absolute -right-8 -top-10 size-40 rounded-full bg-[#f7d7a4]/55 blur-3xl" />
          <div className="absolute -bottom-12 -left-8 size-48 rounded-full bg-[#d3e8d2]/70 blur-3xl" />
          <div className="relative min-w-0 rounded-[2rem] border border-white bg-[#e8efe6] p-3 shadow-[0_28px_80px_-32px_rgba(35,57,45,.35)] sm:p-5">
            <div className="overflow-hidden rounded-[1.5rem] bg-white shadow-sm">
              <div className="flex min-w-0 items-center justify-between gap-2 border-b border-[#edf0eb] px-4 py-4 sm:px-7">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[.16em] text-[#68736b]">Komunitas Anda</p>
                  <p className="mt-1 min-w-0 text-sm font-extrabold">Garuda Pushbike</p>
                </div>
                <span className="shrink-0 rounded-full bg-[#e8f3e7] px-3 py-1.5 text-[11px] font-bold text-[#3d7042]">Trial aktif</span>
              </div>
              <div className="grid min-w-0 grid-cols-2 gap-3 p-3 sm:gap-4 sm:p-6">
                <div className="min-w-0 rounded-2xl bg-[#fff5eb] p-3 sm:p-5">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-white text-[#df7848]"><UsersRound size={18} /></div>
                  <p className="mt-4 text-2xl font-black tracking-tight">Rider</p>
                  <p className="mt-1 text-xs font-medium text-[#665e57]">Daftar Rider komunitas</p>
                </div>
                <div className="min-w-0 rounded-2xl bg-[#eff5ee] p-3 sm:p-5">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-white text-[#639165]"><CalendarCheck2 size={18} /></div>
                  <p className="mt-4 text-2xl font-black tracking-tight">Kelas</p>
                  <p className="mt-1 text-xs font-medium text-[#59675b]">Jadwal dan absen</p>
                </div>
                <div className="col-span-2 min-w-0 rounded-2xl border border-[#edf0eb] p-3 sm:p-5">
                  <div className="flex min-w-0 items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold">Nilai latihan</p>
                      <p className="mt-1 text-xs text-[#68736b]">Kemampuan Rider per latihan</p>
                    </div>
                    <span className="shrink-0 rounded-xl bg-[#f4f7f1] px-2.5 py-2 text-[11px] font-bold text-[#536e53] sm:px-3 sm:text-xs">Contoh rapor</span>
                  </div>
                  <p className="mt-4 text-[10px] font-semibold text-[#68736b]">Nilai kemampuan (%)</p>
                  <div aria-label="Contoh nilai kemampuan meningkat dari 22 ke 78 persen dalam tujuh latihan" className="mt-2 grid h-[104px] grid-cols-7 items-end gap-2 border-b border-[#dce5d9] px-1 sm:gap-3">
                    {[22, 31, 38, 49, 57, 68, 78].map((value, index) => (
                      <div className="flex h-full min-w-0 flex-col items-center justify-end gap-1" key={index}>
                        <span className="text-[9px] font-semibold tabular-nums text-[#536e53]">{value}</span>
                        <div className="w-full rounded-t-md bg-[#6d9864]" style={{ height: `${value}%` }} />
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex justify-between text-[10px] font-medium text-[#68736b]"><span>Latihan pertama</span><span>Latihan terbaru</span></div>
                </div>
                <div className="col-span-2 flex min-w-0 items-center gap-3 rounded-2xl bg-[#f8f7f1] p-3 sm:p-4">
                  <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#f1dfb9] text-[#806632]"><Heart size={18} /></div>
                  <div className="min-w-0"><p className="text-xs font-extrabold">Orang tua bisa ikut memantau</p><p className="mt-1 text-[11px] text-[#606c64]">Nilai, catatan pelatih, dan saran latihan di rumah</p></div>
                </div>
              </div>
            </div>
          </div>
          <div className="mt-3 flex justify-center sm:justify-start">
            <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#dbe7da] bg-white px-3 py-2 text-xs font-bold text-[#476b4c] shadow-sm"><ShieldCheck aria-hidden="true" size={16} />Data tiap komunitas terpisah</span>
          </div>
          <p className="mt-2 text-center text-[11px] text-[#68736b]">Contoh tampilan, bukan data komunitas sungguhan</p>
        </div>
      </section>

      <section id="untuk-siapa" className="border-y border-[#edf0e8] bg-white py-12 sm:py-14">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <h2 className="mb-8 text-center text-2xl font-black tracking-[-.025em] sm:mb-10 sm:text-3xl">Berguna untuk pengurus, pelatih, dan orang tua.</h2>
          <div className="grid gap-7 sm:grid-cols-3 sm:gap-8">
          {[
            ["Pengurus komunitas", "Simpan daftar Rider, atur kelas, dan cek tagihan yang belum lunas."],
            ["Pelatih", "Isi absen setelah latihan, catat kemampuan Rider, dan kirim saran latihan."],
            ["Orang tua", "Lihat jadwal, kehadiran, nilai latihan, dan catatan pelatih untuk anak."],
          ].map(([title, description], index) => (
            <div className="flex gap-4" key={title}>
              <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${index === 0 ? "bg-[#fff0e7] text-[#d96a45]" : index === 1 ? "bg-[#edf5eb] text-[#57835a]" : "bg-[#f4effa] text-[#82659a]"}`}>
                {index === 0 ? <UsersRound size={20} /> : index === 1 ? <ClipboardList size={20} /> : <Heart size={20} />}
              </span>
              <div><h2 className="font-extrabold">{title}</h2><p className="mt-1.5 max-w-xs text-sm leading-6 text-[#748078]">{description}</p></div>
            </div>
          ))}
          </div>
        </div>
      </section>

      <section id="fitur" className="mx-auto max-w-7xl px-5 py-20 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#df6949]">Urusan komunitas sehari-hari</p>
          <h2 className="mt-4 text-3xl font-black tracking-[-.035em] sm:text-5xl">Absen, tagihan, dan catatan latihan komunitas di satu tempat.</h2>
          <p className="mt-4 text-base leading-7 text-[#748078]">Pelatih dan pengurus bisa mengisi data tanpa mencari pesan lama di grup WhatsApp.</p>
        </div>
        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {features.map(({ icon: Icon, title, description, color }) => (
            <article key={title} className="rounded-[1.5rem] border border-[#e9ede6] bg-white p-6 transition hover:-translate-y-1 hover:border-[#d5e0d2] hover:shadow-[0_18px_40px_-28px_rgba(35,57,45,.3)] sm:p-7">
              <span className={`flex size-12 items-center justify-center rounded-2xl ${color === "coral" ? "bg-[#fff0e7] text-[#d96a45]" : color === "blue" ? "bg-[#edf4fa] text-[#5a82a2]" : color === "yellow" ? "bg-[#fbf4df] text-[#a78333]" : color === "green" ? "bg-[#edf5eb] text-[#57835a]" : color === "purple" ? "bg-[#f2eef8] text-[#82659a]" : "bg-[#faedf0] text-[#bf6376]"}`}><Icon size={22} /></span>
              <h3 className="mt-5 text-lg font-extrabold tracking-tight">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#748078]">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="cara-kerja" className="bg-[#eff4eb] py-20 sm:py-24">
        <div className="mx-auto max-w-7xl px-5 sm:px-8 lg:px-12">
          <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr] lg:items-end">
            <div><p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#6a9466]">Mulai dengan sederhana</p><h2 className="mt-4 text-3xl font-black tracking-[-.035em] sm:text-5xl">Mulai dari daftar Rider dan jadwal latihan.</h2></div>
            <p className="max-w-xl text-base leading-7 text-[#6e7c70] lg:justify-self-end">Buat akun komunitas, masukkan Rider dan jadwal kelas, lalu isi absen dan catatan setelah latihan.</p>
          </div>
          <div className="mt-12 grid gap-4 md:grid-cols-3">
            {steps.map(([number, title, description]) => (
              <article key={number} className="rounded-[1.5rem] border border-white bg-white/80 p-6 sm:p-7">
                <p className="text-sm font-black tracking-[.18em] text-[#e36c4c]">{number}</p>
                <h3 className="mt-5 text-xl font-extrabold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#748078]">{description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-8 rounded-[2rem] bg-[#203c30] px-7 py-10 text-white sm:px-10 sm:py-12 lg:flex-row lg:items-center lg:px-14">
          <div className="max-w-2xl"><p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#b6d6a6]">Mulai tanpa biaya</p><h2 className="mt-3 text-3xl font-black tracking-[-.035em] sm:text-4xl">Coba catat latihan komunitas Anda.</h2><p className="mt-3 text-sm leading-6 text-white/80">Buat akun komunitas dan gunakan masa gratis 30 hari untuk mencoba absensi, iuran, dan catatan Rider.</p></div>
          <Link href="/register" className="inline-flex h-12 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#f4c66f] px-6 text-sm font-extrabold text-[#26382c] transition hover:bg-[#ffda8c]">Coba gratis <ArrowRight size={17} /></Link>
        </div>
      </section>

      <footer className="border-t border-[#e9ede6] bg-white px-5 py-7 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <Link href="/" className="flex flex-col text-sm font-extrabold leading-none tracking-tight"><span>PUSHBIKE<span className="text-[#e76245]">ACADEMY</span></span><span className="mt-1 text-[8px] tracking-[.24em] text-[#64716b]">INDONESIA</span></Link>
          <p className="text-xs text-[#68736b]">Untuk pengurus, pelatih, dan orang tua Rider.</p>
          <div className="flex gap-4 text-xs font-bold text-[#64716b]"><Link href="/login" className="hover:text-[#e76245]">Masuk</Link><Link href="/register" className="hover:text-[#e76245]">Coba gratis</Link></div>
        </div>
      </footer>
    </main>
  );
}
