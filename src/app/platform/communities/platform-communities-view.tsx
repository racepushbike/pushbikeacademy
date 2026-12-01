"use client";

import { useMemo, useState } from "react";
import { CommunityControl, type PlatformCommunity } from "./community-control";

type FilterKey = "all" | "pending_approval" | "trial" | "active" | "restricted" | "archived";

export function PlatformCommunitiesView({
  communities,
  plans,
  pendingRequestsCount,
}: {
  communities: PlatformCommunity[];
  plans: Array<{ code: string; name: string }>;
  pendingRequestsCount: number;
}) {
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<FilterKey>("all");

  const stats = useMemo(() => {
    let activeCount = 0;
    let trialCount = 0;
    let unapprovedCount = 0;
    let archivedCount = 0;
    let totalActiveRiders = 0;
    let totalCoaches = 0;

    for (const c of communities) {
      totalActiveRiders += c.activeRiders;
      totalCoaches += c.coachCount;
      if (c.archived_at) {
        archivedCount += 1;
        continue;
      }
      if (c.status === "active") activeCount += 1;
      if (c.status === "trial") trialCount += 1;
      if (!c.approved_at) unapprovedCount += 1;
    }

    return {
      totalCommunities: communities.length,
      activeCount,
      trialCount,
      unapprovedCount,
      archivedCount,
      totalActiveRiders,
      totalCoaches,
      needsAttention: pendingRequestsCount + unapprovedCount,
    };
  }, [communities, pendingRequestsCount]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return communities.filter((c) => {
      if (filter === "pending_approval" && (Boolean(c.archived_at) || Boolean(c.approved_at))) return false;
      if (filter === "trial" && (Boolean(c.archived_at) || c.status !== "trial")) return false;
      if (filter === "active" && (Boolean(c.archived_at) || c.status !== "active")) return false;
      if (filter === "restricted" && (Boolean(c.archived_at) || (c.status !== "expired" && c.status !== "suspended"))) return false;
      if (filter === "archived" && !c.archived_at) return false;

      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        c.adminNames.some((n) => n.toLowerCase().includes(q))
      );
    });
  }, [communities, filter, search]);

  const filterChips: { key: FilterKey; label: string }[] = [
    { key: "all", label: `Semua (${communities.length})` },
    { key: "pending_approval", label: `Menunggu approval (${stats.unapprovedCount})` },
    { key: "trial", label: `Trial (${stats.trialCount})` },
    { key: "active", label: `Aktif (${stats.activeCount})` },
    { key: "restricted", label: "Baca saja / Ditangguhkan" },
    { key: "archived", label: `Arsip (${stats.archivedCount})` },
  ];

  return (
    <div className="mt-7 space-y-6">
      {/* KPI Summary Grid: 2 cols on mobile, 4 cols on desktop */}
      <section aria-label="Ringkasan platform" className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Total Komunitas</p>
          <p className="mt-1.5 text-2xl font-bold">{stats.totalCommunities}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {stats.activeCount} aktif · {stats.trialCount} trial
          </p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Total Rider Aktif</p>
          <p className="mt-1.5 text-2xl font-bold">{stats.totalActiveRiders}</p>
          <p className="mt-1 text-xs text-muted-foreground">Di seluruh komunitas</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Total Coach</p>
          <p className="mt-1.5 text-2xl font-bold">{stats.totalCoaches}</p>
          <p className="mt-1 text-xs text-muted-foreground">Terdaftar di akademi</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs font-medium text-muted-foreground">Perlu Tindakan</p>
          <p className={`mt-1.5 text-2xl font-bold ${stats.needsAttention > 0 ? "text-primary" : ""}`}>
            {stats.needsAttention}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {pendingRequestsCount} paket · {stats.unapprovedCount} approval
          </p>
        </div>
      </section>

      {/* Search & Filter Chips */}
      <section aria-label="Cari dan saring komunitas" className="space-y-3">
        <input
          className="h-11 w-full rounded-xl border border-input bg-card px-4 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari nama komunitas, slug, atau nama admin…"
          type="search"
          value={search}
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          {filterChips.map((chip) => (
            <button
              className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-medium transition ${
                filter === chip.key
                  ? "bg-primary text-primary-foreground"
                  : "border border-border bg-card text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
              key={chip.key}
              onClick={() => setFilter(chip.key)}
              type="button"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </section>

      {/* Community Cards */}
      {filtered.length > 0 ? (
        <section aria-label="Daftar komunitas platform" className="space-y-4">
          {filtered.map((community) => (
            <CommunityControl community={community} key={community.id} plans={plans} />
          ))}
        </section>
      ) : (
        <p className="rounded-2xl border border-dashed border-border bg-card px-4 py-10 text-center text-sm text-muted-foreground">
          Tidak ada komunitas yang cocok dengan pencarian atau filter.
        </p>
      )}
    </div>
  );
}
