import { PageLoader } from "@/components/page-loader";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { signOut } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";
import { requirePlatformAdmin } from "@/lib/platform-admin";
import { type PlatformCommunity } from "./community-control";
import { PlatformCommunitiesView } from "./platform-communities-view";
import { PlanRequestControl } from "./plan-request-control";

export const metadata: Metadata = {
  title: "Panel Super Admin | Pushbike Academy Indonesia",
};

export default function PlatformCommunitiesPage() {
  return (
    <Suspense fallback={<PageLoader label="Memuat komunitas…" />}>
      <PlatformCommunitiesContent />
    </Suspense>
  );
}

async function PlatformCommunitiesContent() {
  const { supabase } = await requirePlatformAdmin();
  const [
    { data: communities, error },
    { data: memberships },
    { data: requests },
    { data: plans },
    { data: activeStudents },
  ] = await Promise.all([
    supabase
      .from("communities")
      .select("id, name, slug, status, plan, trial_ends_at, created_at, archived_at, approved_at, public_registration_enabled, settings")
      .order("created_at", { ascending: false }),
    supabase.from("memberships").select("community_id, user_id, role"),
    supabase.from("subscription_plan_requests").select("id, community_id, requested_plan, created_at").eq("status", "pending").order("created_at"),
    supabase.from("subscription_plans").select("code, name, max_riders, max_coaches"),
    supabase.from("students").select("community_id").eq("is_active", true),
  ]);

  const userIds = [...new Set((memberships ?? []).map((membership) => membership.user_id))];
  const { data: profiles } = userIds.length > 0
    ? await supabase.from("profiles").select("id, full_name, phone").in("id", userIds)
    : { data: [] };

  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const activeRidersByCommunity = new Map<string, number>();
  for (const s of activeStudents ?? []) {
    activeRidersByCommunity.set(s.community_id, (activeRidersByCommunity.get(s.community_id) ?? 0) + 1);
  }

  const communityMembers = new Map<
    string,
    { count: number; coachCount: number; adminNames: string[]; adminOptions: Array<{ userId: string; name: string }>; adminPhones: string[] }
  >();
  for (const membership of memberships ?? []) {
    const entry = communityMembers.get(membership.community_id) ?? {
      count: 0,
      coachCount: 0,
      adminNames: [],
      adminOptions: [],
      adminPhones: [],
    };
    entry.count += 1;
    if (membership.role === "coach") {
      entry.coachCount += 1;
    }
    if (membership.role === "admin") {
      const prof = profileById.get(membership.user_id);
      const adminName = prof?.full_name?.trim() || "Nama belum diisi";
      entry.adminNames.push(adminName);
      entry.adminOptions.push({ userId: membership.user_id, name: adminName });
      if (prof?.phone?.trim()) entry.adminPhones.push(prof.phone.trim());
    }
    communityMembers.set(membership.community_id, entry);
  }

  const planByCode = new Map((plans ?? []).map((plan) => [plan.code, plan]));
  const communityNames = new Map((communities ?? []).map((community) => [community.id, community.name]));

  const mappedCommunities: PlatformCommunity[] = (communities ?? []).map((community) => {
    const memberInfo = communityMembers.get(community.id) ?? {
      count: 0,
      coachCount: 0,
      adminNames: [],
      adminOptions: [],
      adminPhones: [],
    };
    const planInfo = planByCode.get(community.plan);
    const settingsObj = community.settings && typeof community.settings === "object" && !Array.isArray(community.settings)
      ? (community.settings as Record<string, unknown>)
      : {};

    return {
      id: community.id,
      name: community.name,
      slug: community.slug,
      status: community.status as PlatformCommunity["status"],
      plan: community.plan,
      trial_ends_at: community.trial_ends_at,
      created_at: community.created_at,
      archived_at: community.archived_at,
      approved_at: community.approved_at,
      public_registration_enabled: community.public_registration_enabled,
      count: memberInfo.count,
      activeRiders: activeRidersByCommunity.get(community.id) ?? 0,
      coachCount: memberInfo.coachCount,
      maxRiders: planInfo?.max_riders ?? null,
      maxCoaches: planInfo?.max_coaches ?? null,
      adminNames: memberInfo.adminNames,
      adminOptions: memberInfo.adminOptions,
      adminPhones: memberInfo.adminPhones,
      contactPhone: typeof settingsObj.contact_phone === "string" && settingsObj.contact_phone.trim() ? settingsObj.contact_phone.trim() : null,
      trainingLocation: typeof settingsObj.training_location === "string" && settingsObj.training_location.trim() ? settingsObj.training_location.trim() : null,
    };
  });

  return (
    <main className="community-theme min-h-screen bg-background px-4 py-5 text-foreground sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-end sm:justify-between sm:pb-6">
          <div>
            <Link className="text-xs font-semibold uppercase tracking-[0.16em] text-primary sm:text-sm" href="/dashboard">
              Pushbike Academy Indonesia
            </Link>
            <p className="mt-4 text-sm font-semibold text-primary">Mode Super Admin</p>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-4xl">Panel Platform &amp; Komunitas</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" href="/platform/billing">
              Pendapatan
            </Link>
            <Link className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" href="/platform/plans">
              Paket &amp; Harga
            </Link>
            <Link className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" href="/platform/announcements">
              Pengumuman
            </Link>
            <Link className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" href="/platform/exercises">
              Bank Latihan
            </Link>
            <Link className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" href="/platform/audit-logs">
              Log Audit
            </Link>
            <Link className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" href="/platform/templates">
              Template kurikulum
            </Link>
            <Link className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" href="/dashboard?stay=1">
              Komunitas saya
            </Link>
            <form action={signOut}>
              <button className="inline-flex min-h-10 items-center rounded-xl border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground sm:text-sm" type="submit">
                Keluar
              </button>
            </form>
            <ThemeToggle />
          </div>
        </header>

        <div className="mt-5 rounded-xl bg-muted px-4 py-3 text-xs leading-5 text-muted-foreground sm:text-sm sm:leading-6">
          Pantau seluruh komunitas, kuota Rider/Coach, persetujuan pendaftaran publik, dan permintaan upgrade paket. Demi privasi anak, data detail Rider &amp; kas internal hanya dapat diakses oleh masing-masing komunitas.
        </div>

        <section aria-labelledby="plan-requests-heading" className="mt-6" id="plan-requests">
          <h2 className="text-lg font-semibold sm:text-xl" id="plan-requests-heading">Permintaan paket</h2>
          {requests && requests.length > 0 ? (
            <div className="mt-3 space-y-3">
              {requests.map((request) => (
                <PlanRequestControl
                  communityName={communityNames.get(request.community_id) ?? "Komunitas"}
                  createdAt={request.created_at}
                  key={request.id}
                  planName={planByCode.get(request.requested_plan)?.name ?? request.requested_plan}
                  requestId={request.id}
                />
              ))}
            </div>
          ) : (
            <p className="mt-2 text-sm text-muted-foreground">Belum ada permintaan paket yang menunggu.</p>
          )}
        </section>

        {error ? (
          <p className="mt-6 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Daftar komunitas belum dapat dimuat. Coba muat ulang halaman.
          </p>
        ) : (
          <PlatformCommunitiesView
            communities={mappedCommunities}
            pendingRequestsCount={requests?.length ?? 0}
            plans={(plans ?? []).map((plan) => ({ code: plan.code, name: plan.name }))}
          />
        )}
      </div>
    </main>
  );
}
