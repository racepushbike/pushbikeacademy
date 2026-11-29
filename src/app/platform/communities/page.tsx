import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { CommunityControl } from "./community-control";
import { PlanRequestControl } from "./plan-request-control";

export const metadata: Metadata = {
  title: "Kelola Komunitas | Pushbike Academy Indonesia",
};

export default function PlatformCommunitiesPage() {
  return (
    <Suspense fallback={<main className="community-theme min-h-screen bg-background px-5 py-8 text-foreground sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat komunitas…</p></main>}>
      <PlatformCommunitiesContent />
    </Suspense>
  );
}

async function PlatformCommunitiesContent() {
  const { supabase } = await requirePlatformAdmin();
  const [{ data: communities, error }, { data: memberships }, { data: requests }, { data: plans }] = await Promise.all([
    supabase
      .from("communities")
      .select("id, name, slug, status, plan, trial_ends_at, created_at, archived_at, approved_at, public_registration_enabled")
      .order("created_at", { ascending: false }),
    supabase.from("memberships").select("community_id, user_id, role"),
    supabase.from("subscription_plan_requests").select("id, community_id, requested_plan, created_at").eq("status", "pending").order("created_at"),
    supabase.from("subscription_plans").select("code, name"),
  ]);
  const userIds = [...new Set((memberships ?? []).map((membership) => membership.user_id))];
  const { data: profiles } = userIds.length > 0
    ? await supabase.from("profiles").select("id, full_name").in("id", userIds)
    : { data: [] };
  const profileNames = new Map((profiles ?? []).map((profile) => [profile.id, profile.full_name]));
  const communityMembers = new Map<string, { count: number; adminNames: string[] }>();
  for (const membership of memberships ?? []) {
    const community = communityMembers.get(membership.community_id) ?? { count: 0, adminNames: [] };
    community.count += 1;
    if (membership.role === "admin") {
      community.adminNames.push(profileNames.get(membership.user_id)?.trim() || "Nama belum diisi");
    }
    communityMembers.set(membership.community_id, community);
  }
  const communityNames = new Map((communities ?? []).map((community) => [community.id, community.name]));
  const planNames = new Map((plans ?? []).map((plan) => [plan.code, plan.name]));

  return (
    <main className="community-theme min-h-screen bg-background px-4 py-6 text-foreground sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-border pb-6">
          <div>
            <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href="/dashboard">Pushbike Academy Indonesia</Link>
            <p className="mt-5 text-sm font-semibold text-primary">Pengaturan platform</p>
            <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Kelola komunitas</h1>
          </div>
          <div className="flex items-center gap-2">
            <Link className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href="/dashboard">Kembali ke dashboard</Link>
            <ThemeToggle />
          </div>
        </header>

        <div className="mt-5 rounded-xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">
          Permintaan paket muncul di sini. Aktifkan paket setelah pembayaran dikonfirmasi. Arsip menyembunyikan komunitas dari anggota tanpa menghapus data.
        </div>

        <section aria-labelledby="plan-requests-heading" className="mt-7" id="plan-requests">
          <h2 className="text-xl font-semibold" id="plan-requests-heading">Permintaan paket</h2>
          {requests && requests.length > 0 ? <div className="mt-4 space-y-3">
            {requests.map((request) => <PlanRequestControl
              communityName={communityNames.get(request.community_id) ?? "Komunitas"}
              createdAt={request.created_at}
              key={request.id}
              planName={planNames.get(request.requested_plan) ?? request.requested_plan}
              requestId={request.id}
            />)}
          </div> : <p className="mt-2 text-sm text-muted-foreground">Belum ada permintaan yang menunggu.</p>}
        </section>

        {error ? (
          <p className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">Daftar komunitas belum dapat dimuat. Coba muat ulang halaman.</p>
        ) : communities && communities.length > 0 ? (
          <section aria-label="Daftar komunitas platform" className="mt-8 space-y-4">
            {communities.map((community) => (
              <CommunityControl
                community={{ ...community, ...(communityMembers.get(community.id) ?? { count: 0, adminNames: [] }) }}
                plans={(plans ?? []).map((plan) => ({ code: plan.code, name: plan.name }))}
                key={community.id}
              />
            ))}
          </section>
        ) : (
          <p className="mt-6 rounded-xl border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">Belum ada komunitas.</p>
        )}
      </div>
    </main>
  );
}
