import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { getTrialState, type CommunityStatus } from "@/lib/trial";

export const metadata: Metadata = {
  title: "Komunitas | Pushbike Academy",
};

export default function CommunityPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 py-8 sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat komunitas…</p></main>}>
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
      .select("id, name, slug, status, trial_started_at, trial_ends_at")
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

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-4 border-b border-border pb-6">
          <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href="/">
            Pushbike Academy
          </Link>
          <div className="flex items-center gap-2">
            <Link className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href="/dashboard">
              Komunitas
            </Link>
            <form action={signOut}>
              <button className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" type="submit">
                Keluar
              </button>
            </form>
          </div>
        </header>

        <section className="py-10 sm:py-14">
          <p className="text-sm font-semibold text-primary">/{community.slug}</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{community.name}</h1>
          <div className="mt-4 flex flex-wrap gap-2 text-sm">
            <span className="rounded-full bg-muted px-3 py-1.5 font-medium capitalize text-muted-foreground">
              Peran: {roles}
            </span>
            <span className="rounded-full bg-muted px-3 py-1.5 font-medium text-muted-foreground">
              {trialState.label}
            </span>
          </div>

          {trialState.isReadOnly && (
            <p className="mt-8 rounded-2xl border border-amber-300/60 bg-amber-50 p-5 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
              Komunitas ini dalam mode baca saja. Data tetap tersimpan, tetapi perubahan tidak dapat dilakukan.
            </p>
          )}

          <div className="mt-10 rounded-2xl border border-border bg-card p-6 sm:p-8">
            <h2 className="text-lg font-semibold">Operasional akademi</h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Akses akademi dan iuran komunitas sesuai peran Anda.
            </p>
            {(isStaff || canViewBilling) && (
              <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {isAdmin && (
                  <>
                    <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/students`}>
                      <span className="block font-medium">Rider</span>
                      <span className="mt-1 block text-sm text-muted-foreground">Tambah, ubah, dan nonaktifkan Rider.</span>
                    </Link>
                    <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/classes`}>
                      <span className="block font-medium">Kelas</span>
                      <span className="mt-1 block text-sm text-muted-foreground">Atur jadwal, pelatih, dan daftar Rider kelas.</span>
                    </Link>
                    <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/curriculum`}>
                      <span className="block font-medium">Kurikulum</span>
                      <span className="mt-1 block text-sm text-muted-foreground">Atur level, skill, dan indikator penilaian.</span>
                    </Link>
                  </>
                )}
                {isStaff && (
                  <>
                    <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/attendance`}>
                      <span className="block font-medium">Absensi</span>
                      <span className="mt-1 block text-sm text-muted-foreground">Catat kehadiran per kelas dan tanggal.</span>
                    </Link>
                    <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/assessments`}>
                      <span className="block font-medium">Penilaian</span>
                      <span className="mt-1 block text-sm text-muted-foreground">Catat dan koreksi hasil kemampuan Rider.</span>
                    </Link>
                    <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/coaching`}>
                      <span className="block font-medium">Catatan dan latihan</span>
                      <span className="mt-1 block text-sm text-muted-foreground">Kelola catatan dan rekomendasi latihan Rider.</span>
                    </Link>
                  </>
                )}
                {canViewBilling && (
                  <>
                    <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/billing`}>
                      <span className="block font-medium">Iuran</span>
                      <span className="mt-1 block text-sm text-muted-foreground">
                        {isAdmin ? "Buat tagihan dan catat pembayaran." : "Lihat tagihan Rider Anda."}
                      </span>
                    </Link>
                    {isParent && <Link className="rounded-xl border border-border p-4 transition hover:border-primary/40 hover:bg-muted/50" href={`/communities/${communityId}/progress`}>
                      <span className="block font-medium">Progres Rider</span>
                      <span className="mt-1 block text-sm text-muted-foreground">Lihat perkembangan dan riwayat penilaian anak Anda.</span>
                    </Link>}
                  </>
                )}
              </div>
            )}
            <p className="mt-6 text-xs text-muted-foreground">
              Trial dimulai {new Date(community.trial_started_at).toLocaleDateString("id-ID")}.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
