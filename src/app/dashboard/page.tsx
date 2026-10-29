import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { signOut } from "@/app/actions/auth";
import { createClient } from "@/lib/supabase/server";
import { getTrialState, type CommunityStatus } from "@/lib/trial";

export const metadata: Metadata = {
  title: "Komunitas | Pushbike Academy",
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 py-8 sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat komunitas…</p></main>}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection();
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
      .select("id, name, slug, status, trial_ends_at")
      .in("id", communityIds)
      .order("name")
    : { data: [] };

  const roles = new Map(memberships?.map((membership) => [membership.community_id, membership.role]));
  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex items-center justify-between gap-4 border-b border-border pb-6">
          <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href="/">
            Pushbike Academy
          </Link>
          <div className="flex items-center gap-2">
            {platformAdmin && <Link className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href="/platform/templates">Template platform</Link>}
            <form action={signOut}>
              <button className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" type="submit">
                Keluar
              </button>
            </form>
          </div>
        </header>

        <section className="py-10 sm:py-14">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-sm font-semibold text-primary">Ruang Anda</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Komunitas</h1>
              <p className="mt-3 text-muted-foreground">Pilih komunitas untuk melihat status dan masa trial.</p>
            </div>
            <Link className="inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/85" href="/communities/new">
              Buat komunitas
            </Link>
          </div>

          {error ? (
            <p className="mt-8 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              Daftar komunitas belum dapat dimuat. Coba muat ulang halaman.
            </p>
          ) : communities && communities.length > 0 ? (
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {communities.map((community) => (
                <Link
                  className="group rounded-2xl border border-border bg-card p-6 transition hover:border-primary/40 hover:shadow-sm"
                  href={`/communities/${community.id}`}
                  key={community.id}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-lg font-semibold tracking-tight group-hover:text-primary">{community.name}</h2>
                      <p className="mt-1 text-sm text-muted-foreground">/komunitas/{community.slug}</p>
                    </div>
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-medium capitalize text-muted-foreground">
                      {roles.get(community.id)}
                    </span>
                  </div>
                  <p className="mt-6 text-sm font-medium text-foreground">
                    {getTrialState(community.status as CommunityStatus, community.trial_ends_at).label}
                  </p>
                </Link>
              ))}
            </div>
          ) : (
            <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-8 text-center sm:p-12">
              <h2 className="text-lg font-semibold">Belum ada komunitas</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                Buat komunitas pertama. Akun Anda akan menjadi admin dan mendapat trial gratis 30 hari.
              </p>
              <Link className="mt-6 inline-flex h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/85" href="/communities/new">
                Buat komunitas
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
