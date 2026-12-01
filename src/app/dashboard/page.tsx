import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { getTrialState, type CommunityStatus } from "@/lib/trial";

export const metadata: Metadata = {
  title: "Komunitas | Pushbike Academy Indonesia",
};

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ stay?: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen bg-[#fbfaf7] px-4 py-6 text-[#748078] dark:bg-[#0f1512] dark:text-[#9aa89e] sm:px-8 sm:py-8"><p className="mx-auto max-w-5xl py-16 text-sm">Memuat komunitas…</p></main>}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ stay?: string }>;
}) {
  await connection();
  const { stay } = await searchParams;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getClaims();
  const userId = authData?.claims.sub;

  if (!userId) redirect("/login");

  const [{ data: memberships, error }, { data: platformAdmin }] = await Promise.all([
    supabase
      .from("memberships")
      .select("community_id, role")
      .eq("user_id", userId),
    supabase
      .from("platform_admins")
      .select("user_id")
      .eq("user_id", userId)
      .maybeSingle(),
  ]);

  const communityIds = memberships?.map((membership) => membership.community_id) ?? [];
  const { data: communities } = communityIds.length > 0
    ? await supabase
      .from("communities")
      .select("id, name, slug, logo_url, status, trial_ends_at")
      .in("id", communityIds)
      .order("name")
    : { data: [] };

  if (memberships?.length === 1 && memberships[0].role === "parent" && communities?.length === 1) {
    redirect(`/communities/${memberships[0].community_id}/progress`);
  }

  // Super Admin murni tanpa komunitas langsung diarahkan ke Panel Super Admin
  if (platformAdmin && stay !== "1" && (!communities || communities.length === 0)) {
    redirect("/platform/communities");
  }

  const roles = new Map(memberships?.map((membership) => [membership.community_id, membership.role]));
  const isParentOnly = Boolean(memberships?.length && memberships.every((m) => m.role === "parent"));
  return (
    <main className="min-h-screen bg-[#fbfaf7] px-4 py-5 text-[#17211e] dark:bg-[#0f1512] dark:text-[#edf2ee] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-3 border-b border-[#e9ede6] pb-5 dark:border-[#28352e] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:pb-6">
          <Link className="inline-flex min-h-11 items-center gap-2.5 text-sm font-extrabold tracking-tight" href="/">
            <BrandLogo size="sm" />
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            {isParentOnly && (
              <Link className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-[#64716b] transition hover:bg-white hover:text-[#17211e] dark:text-[#9aa89e] dark:hover:bg-[#161f1b] dark:hover:text-[#edf2ee]" href="/children">Profil anak &amp; pendaftaran</Link>
            )}
            {platformAdmin && <>
              <Link className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-[#64716b] transition hover:bg-white hover:text-[#17211e] dark:text-[#9aa89e] dark:hover:bg-[#161f1b] dark:hover:text-[#edf2ee]" href="/platform/communities">Komunitas platform</Link>
              <Link className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-[#64716b] transition hover:bg-white hover:text-[#17211e] dark:text-[#9aa89e] dark:hover:bg-[#161f1b] dark:hover:text-[#edf2ee]" href="/platform/communities#plan-requests">Permintaan paket</Link>
              <Link className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-[#64716b] transition hover:bg-white hover:text-[#17211e] dark:text-[#9aa89e] dark:hover:bg-[#161f1b] dark:hover:text-[#edf2ee]" href="/platform/templates">Template platform</Link>
            </>}
            <form action={signOut}>
              <button className="inline-flex min-h-11 items-center rounded-xl px-3 py-2 text-sm font-semibold text-[#64716b] transition hover:bg-white hover:text-[#17211e] dark:text-[#9aa89e] dark:hover:bg-[#161f1b] dark:hover:text-[#edf2ee]" type="submit">
                Keluar
              </button>
            </form>
            <ThemeToggle />
          </div>
        </header>

        <section className="py-8 sm:py-14">
          {platformAdmin && (
            <div className="mb-8 rounded-2xl border border-[#203c30]/15 bg-[#203c30] p-5 text-white dark:border-[#2f5242] sm:p-6">
              <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-[#b6d6a6]">Mode Super Admin</p>
              <h2 className="mt-1.5 text-xl font-bold tracking-tight sm:text-2xl">Panel Pengelola Platform</h2>
              <p className="mt-1 text-sm text-white/75">
                Pantau semua komunitas, kuota Rider/Coach, persetujuan pendaftaran publik, permintaan paket, dan template kurikulum.
              </p>
              <div className="mt-4 flex flex-col gap-2.5 sm:flex-row sm:flex-wrap">
                <Link
                  className="inline-flex min-h-11 items-center justify-center rounded-xl bg-[#f4c66f] px-4 text-sm font-bold text-[#26382c] transition hover:bg-[#ffda8c]"
                  href="/platform/communities"
                >
                  Buka Kelola Komunitas
                </Link>
                <Link
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-white/25 bg-white/10 px-4 text-sm font-semibold text-white transition hover:bg-white/20"
                  href="/platform/templates"
                >
                  Template Kurikulum
                </Link>
              </div>
            </div>
          )}

          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end sm:gap-5">
            <div>
              <p className="text-sm font-extrabold text-[#df6949]">Ruang Anda</p>
              <h1 className="mt-2 text-3xl font-black tracking-[-.04em] sm:text-4xl">Komunitas</h1>
              <p className="mt-3 max-w-xl text-sm leading-6 text-[#748078] dark:text-[#9aa89e] sm:text-base">Pilih komunitas untuk melihat status dan masa trial.</p>
            </div>
            <Link className="inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#e76245] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-14px_#bd4934] transition hover:bg-[#d65337] sm:w-auto" href="/communities/new">
              Buat komunitas
            </Link>
          </div>

          {error ? (
            <p className="mt-8 rounded-xl border border-[#f2c7bb] bg-[#fff0e7] px-4 py-3 text-sm text-[#a74330] dark:border-[#5a2b20] dark:bg-[#2d1814] dark:text-[#f8a998]">
              Daftar komunitas belum dapat dimuat. Coba muat ulang halaman.
            </p>
          ) : communities && communities.length > 0 ? (
            <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-4">
              {communities.map((community) => (
                <Link
                  className="group block min-w-0 rounded-2xl border border-[#e9ede6] bg-white p-4 transition hover:border-[#e76245]/40 hover:shadow-[0_18px_40px_-28px_rgba(35,57,45,.3)] dark:border-[#28352e] dark:bg-[#161f1b] dark:hover:border-[#e76245]/50 dark:hover:shadow-none sm:p-6"
                  href={`/communities/${community.id}`}
                  key={community.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex min-w-0 items-start gap-3">
                      {community.logo_url && <Image alt="" className="size-12 shrink-0 rounded-xl bg-[#f5f5f1] object-contain p-1 dark:bg-[#1e2a23]" height={48} src={community.logo_url} unoptimized width={48} />}
                      <div className="min-w-0">
                      <h2 className="break-words text-lg font-extrabold tracking-tight group-hover:text-[#d65337] dark:group-hover:text-[#f08b5c]">{community.name}</h2>
                      <p className="mt-1 break-all text-sm text-[#89928b] dark:text-[#9aa89e]">/komunitas/{community.slug}</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-[#eff5ee] px-3 py-1 text-xs font-bold capitalize text-[#4c8051] dark:bg-[#1e2e20] dark:text-[#8fd18b]">
                      {roles.get(community.id)}
                    </span>
                  </div>
                  <p className="mt-6 text-sm font-bold text-[#34413b] dark:text-[#d3dfd6]">
                    {getTrialState(community.status as CommunityStatus, community.trial_ends_at).label}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-6 rounded-2xl border border-dashed border-[#d9ded8] bg-white p-5 text-center dark:border-[#2e3d35] dark:bg-[#161f1b] sm:mt-8 sm:p-12">
              <h2 className="text-lg font-extrabold">Belum ada komunitas</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-[#748078] dark:text-[#9aa89e]">
                Buat komunitas pertama. Akun Anda akan menjadi admin dan mendapat trial gratis 30 hari.
              </p>
              <Link className="mt-6 inline-flex h-12 w-full items-center justify-center rounded-xl bg-[#e76245] px-5 text-sm font-bold text-white shadow-[0_10px_24px_-14px_#bd4934] transition hover:bg-[#d65337] sm:w-auto" href="/communities/new">
                Buat komunitas
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
