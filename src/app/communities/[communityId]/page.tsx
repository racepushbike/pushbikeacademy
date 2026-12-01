import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import {
  ArrowDownRight,
  ArrowRight,
  Bike,
  BookOpenCheck,
  CalendarCheck2,
  ClipboardCheck,
  Heart,
  NotebookPen,
  UsersRound,
  WalletCards,
  type LucideIcon,
} from "lucide-react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { getTrialState, type CommunityStatus } from "@/lib/trial";

export const metadata: Metadata = {
  title: "Komunitas | Pushbike Academy Indonesia",
};

export default function CommunityPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  return (
    <Suspense fallback={<main className="community-theme min-h-screen bg-background px-5 py-8 text-foreground sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat komunitas…</p></main>}>
      <CommunityContent params={params} />
    </Suspense>
  );
}

async function CommunityContent({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  await connection();
  const { communityId } = await params;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getClaims();
  const userId = authData?.claims.sub;
  if (!userId) redirect("/login");

  const [{ data: community }, { data: memberships }] = await Promise.all([
    supabase
      .from("communities")
      .select("id, name, slug, logo_url, status, trial_started_at, trial_ends_at")
      .eq("id", communityId)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select("role")
      .eq("community_id", communityId)
      .eq("user_id", userId)
  ]);

  if (!community || !memberships?.length) notFound();
  const isAdmin = memberships.some((membership) => membership.role === "admin");
  const isStaff = memberships.some((membership) => membership.role === "admin" || membership.role === "coach");
  const isParent = memberships.some((membership) => membership.role === "parent");
  const canViewBilling = memberships.some((membership) => membership.role === "admin" || membership.role === "parent");
  const roles = memberships.map((membership) => membership.role).join(", ");

  const trialState = getTrialState(community.status as CommunityStatus, community.trial_ends_at);
  const route = `/communities/${communityId}`;
  const operationLinks: {
    href: string;
    title: string;
    description: string;
    icon: LucideIcon;
    iconStyle: string;
  }[] = [];

  if (isAdmin) {
    operationLinks.push(
      { href: `${route}/students`, title: "Rider", description: "Tambah, ubah, dan nonaktifkan Rider.", icon: UsersRound, iconStyle: "bg-[#fff0e7] text-[#d96a45] dark:bg-[#311f18] dark:text-[#f08b5c]" },
      { href: `${route}/classes`, title: "Kelas", description: "Atur jadwal, coach, dan daftar Rider.", icon: CalendarCheck2, iconStyle: "bg-[#edf4fa] text-[#5a82a2] dark:bg-[#1a2834] dark:text-[#7db3dd]" },
      { href: `${route}/registrations`, title: "Pendaftaran", description: "Verifikasi pendaftaran reguler dan Free Trial.", icon: ClipboardCheck, iconStyle: "bg-[#fff4e5] text-[#9a5b13] dark:bg-[#332717] dark:text-[#f4b860]" },
      { href: `${route}/coaches`, title: "Rekap Coach", description: "Lihat jumlah sesi mengajar dan coach pengganti.", icon: UsersRound, iconStyle: "bg-[#edf4fa] text-[#5a82a2] dark:bg-[#1a2834] dark:text-[#7db3dd]" },
      { href: `${route}/curriculum`, title: "Kurikulum", description: "Susun level, skill, dan indikator komunitas.", icon: BookOpenCheck, iconStyle: "bg-[#edf5eb] text-[#57835a] dark:bg-[#1c2b1e] dark:text-[#8fd18b]" },
      { href: `${route}/members`, title: "Anggota", description: "Lihat coach dan wali, cabut akses, atau kirim tautan baru.", icon: UsersRound, iconStyle: "bg-[#f2eef8] text-[#82659a] dark:bg-[#282032] dark:text-[#c5a7df]" },
    );
  }

  if (isStaff) {
    operationLinks.push(
      { href: `${route}/attendance`, title: "Absensi", description: "Catat kehadiran per kelas dan pertemuan.", icon: CalendarCheck2, iconStyle: "bg-[#edf4fa] text-[#5a82a2] dark:bg-[#1a2834] dark:text-[#7db3dd]" },
      { href: `${route}/assessments`, title: "Penilaian", description: "Catat dan koreksi hasil kemampuan Rider.", icon: ClipboardCheck, iconStyle: "bg-[#f2eef8] text-[#82659a] dark:bg-[#282032] dark:text-[#c5a7df]" },
      { href: `${route}/coaching`, title: "Catatan dan latihan", description: "Bagikan catatan serta saran latihan Rider.", icon: NotebookPen, iconStyle: "bg-[#faedf0] text-[#bf6376] dark:bg-[#331d22] dark:text-[#e88a9d]" },
      { href: `${route}/races`, title: "Riwayat Lomba", description: "Catat event, kategori, dan podium Rider.", icon: ClipboardCheck, iconStyle: "bg-[#fff4e5] text-[#9a5b13] dark:bg-[#332717] dark:text-[#f4b860]" },
    );
  }

  operationLinks.push({
    href: `${route}/announcements`,
    title: "Pengumuman",
    description: "Informasi resmi komunitas untuk semua anggota atau per kelas.",
    icon: NotebookPen,
    iconStyle: "bg-[#edf5eb] text-[#57835a] dark:bg-[#1c2b1e] dark:text-[#8fd18b]",
  });

  if (canViewBilling) {
    if (isParent) {
      operationLinks.push({ href: `${route}/schedule`, title: "Jadwal dan kehadiran", description: "Lihat jadwal kelas dan catatan hadir Rider.", icon: CalendarCheck2, iconStyle: "bg-[#edf4fa] text-[#5a82a2] dark:bg-[#1a2834] dark:text-[#7db3dd]" });
    }
    operationLinks.push({
      href: `${route}/billing`,
      title: "Iuran",
      description: isAdmin ? "Buat tagihan dan catat pembayaran." : "Lihat tagihan Rider Anda.",
      icon: WalletCards,
      iconStyle: "bg-[#fbf4df] text-[#a78333] dark:bg-[#332a17] dark:text-[#ebc367]",
    });
    if (isParent) {
      operationLinks.push({ href: `${route}/progress`, title: "Progres Rider", description: "Lihat perkembangan dan riwayat penilaian anak.", icon: Heart, iconStyle: "bg-[#edf5eb] text-[#57835a] dark:bg-[#1c2b1e] dark:text-[#8fd18b]" });
    }
  }

  if (isAdmin) {
    operationLinks.push(
      { href: `${route}/cashbook`, title: "Kas Komunitas", description: "Catat pemasukan, pengeluaran, saldo kas, dan cetak laporan PDF.", icon: WalletCards, iconStyle: "bg-[#edf5eb] text-[#57835a] dark:bg-[#1c2b1e] dark:text-[#8fd18b]" },
      { href: `${route}/settings`, title: "Pengaturan komunitas", description: "Ubah nama, logo, kontak, dan lokasi latihan.", icon: UsersRound, iconStyle: "bg-[#edf4fa] text-[#5a82a2] dark:bg-[#1a2834] dark:text-[#7db3dd]" },
      { href: `${route}/subscription`, title: "Paket", description: "Lihat batas paket dan minta perubahan langganan.", icon: WalletCards, iconStyle: "bg-[#fbf4df] text-[#a78333] dark:bg-[#332a17] dark:text-[#ebc367]" },
    );
  }

  const primaryAction = isAdmin
    ? { href: `${route}/students`, label: "Kelola data Rider" }
    : isStaff
      ? { href: `${route}/attendance`, label: "Buka absensi" }
      : { href: `${route}/progress`, label: "Lihat progres Rider" };

  return (
    <main className="community-theme min-h-screen bg-background px-4 py-5 text-foreground sm:px-8 sm:py-8">
      <div className="mx-auto max-w-7xl">
        <header className="flex flex-col gap-3 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-6">
          <Link className="inline-flex min-h-11 items-center gap-2.5 text-sm font-extrabold tracking-tight" href="/">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <Link className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-card hover:text-foreground" href="/dashboard">
              Daftar komunitas
            </Link>
            <form action={signOut}>
              <button className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-muted-foreground transition hover:bg-card hover:text-foreground" type="submit">
                Keluar
              </button>
            </form>
            <ThemeToggle />
          </div>
        </header>

        <section className="pb-12 pt-6 sm:pb-16 sm:pt-10">
          <div className="relative isolate overflow-hidden rounded-[2rem] bg-[#203c30] p-6 text-white shadow-[0_28px_70px_-34px_rgba(35,57,45,.5)] dark:border dark:border-[#2f5242] dark:shadow-none sm:p-10 lg:grid lg:grid-cols-[1fr_280px] lg:items-center lg:gap-10 lg:p-12">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 -z-10 size-72 rounded-full bg-[#e76245]/25 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-40 left-1/3 -z-10 size-80 rounded-full bg-[#b6d6a6]/15 blur-3xl" />
            <div className="relative">
              <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#b6d6a6]">Ruang komunitas</p>
              <div className="mt-3 flex items-center gap-4">
                {community.logo_url && <Image alt={`Logo ${community.name}`} className="size-14 shrink-0 rounded-2xl bg-white object-contain p-1.5 sm:size-16" height={64} src={community.logo_url} unoptimized width={64} />}
                <h1 className="max-w-3xl break-words text-4xl font-black leading-[1.04] tracking-[-.05em] sm:text-5xl lg:text-[3.5rem]">{community.name}</h1>
              </div>
              <p className="mt-4 max-w-xl text-sm leading-6 text-white/70 sm:text-base sm:leading-7">
                Kelola kegiatan akademi dan dampingi perkembangan Rider dari satu tempat.
              </p>
              <div className="mt-5 flex flex-wrap gap-2">
                <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold capitalize text-white/90 sm:text-sm">Peran: {roles}</span>
                <span className="rounded-full border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-bold text-white/90 sm:text-sm">{trialState.label}</span>
              </div>
              <div className="mt-7 flex flex-col gap-3 sm:flex-row">
                <Link className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#f4c66f] px-5 text-sm font-extrabold text-[#26382c] transition hover:bg-[#ffda8c]" href={primaryAction.href}>
                  {primaryAction.label} <ArrowRight size={17} />
                </Link>
                <a className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-white/20 px-5 text-sm font-bold text-white transition hover:bg-white/10" href="#operasional">
                  Semua fitur <ArrowDownRight size={17} />
                </a>
              </div>
            </div>
            <div className="relative mt-8 hidden rounded-[1.5rem] border border-white/10 bg-white/[.06] p-6 lg:block">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-[#e76245] text-white shadow-lg shadow-black/15"><Bike size={30} /></span>
              <p className="mt-6 text-xs font-extrabold uppercase tracking-[.17em] text-white/50">Komunitas Anda</p>
              <p className="mt-2 break-all text-lg font-extrabold">/{community.slug}</p>
              <div className="mt-6 border-t border-white/10 pt-4">
                <p className="text-xs text-white/50">Trial dimulai</p>
                <p className="mt-1 text-sm font-bold text-white/90">{new Date(community.trial_started_at).toLocaleDateString("id-ID")}</p>
              </div>
            </div>
          </div>

          {trialState.isReadOnly && (
            <p className="mt-5 rounded-2xl border border-[#edc977] bg-[#fff8e7] p-4 text-sm leading-6 text-[#755b1f] dark:border-[#634c1c] dark:bg-[#2a2211] dark:text-[#f5d58b] sm:p-5">
              Komunitas ini dalam mode baca saja. Data tetap tersimpan, tetapi perubahan tidak dapat dilakukan.
            </p>
          )}

          <section aria-labelledby="operations-heading" className="mt-10 sm:mt-14" id="operasional">
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-[.2em] text-[#df6949]">Pusat kegiatan</p>
                <h2 className="mt-2 text-2xl font-black tracking-[-.04em] sm:text-3xl" id="operations-heading">Apa yang ingin dilakukan?</h2>
              </div>
              <p className="max-w-lg text-sm leading-6 text-muted-foreground">Pilih bagian yang ingin Anda kelola. Akses fitur mengikuti peran Anda di komunitas.</p>
            </div>
            <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 sm:gap-4">
              {operationLinks.map(({ href, title, description, icon: Icon, iconStyle }, index) => (
                <Link className="group relative flex min-h-40 flex-col rounded-[1.5rem] border border-border bg-card p-5 transition hover:-translate-y-1 hover:border-[#e76245]/35 hover:shadow-[0_20px_45px_-30px_rgba(35,57,45,.38)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e76245] dark:hover:border-[#e76245]/50 dark:hover:shadow-none sm:p-6" href={href} key={title}>
                  <div className="flex items-start justify-between gap-3">
                    <span className={`flex size-11 items-center justify-center rounded-2xl ${iconStyle}`}><Icon size={21} /></span>
                    <span className="text-xs font-extrabold tracking-[.14em] text-muted-foreground/70">{String(index + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold tracking-tight group-hover:text-[#d65337] dark:group-hover:text-[#f08b5c]">{title}</h3>
                  <p className="mt-1.5 text-sm leading-6 text-muted-foreground">{description}</p>
                  <span aria-hidden="true" className="absolute bottom-5 right-5 text-border transition group-hover:translate-x-1 group-hover:text-[#e76245] sm:bottom-6 sm:right-6"><ArrowRight size={18} /></span>
                </Link>
              ))}
            </div>
          </section>
        </section>
      </div>
    </main>
  );
}
