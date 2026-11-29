import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  RaceResultsManager,
  type RaceResultItem,
} from "@/components/race-results-manager";

export const metadata: Metadata = {
  title: "Riwayat Lomba | Pushbike Academy Indonesia",
};

export default function CommunityRacesPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#fbfaf7] px-4 py-6 text-[#748078] dark:bg-[#0f1512] dark:text-[#9aa89e] sm:px-8 sm:py-8">
          <p className="mx-auto max-w-5xl py-16 text-sm">Memuat riwayat lomba…</p>
        </main>
      }
    >
      <CommunityRacesContent params={params} />
    </Suspense>
  );
}

async function CommunityRacesContent({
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
    supabase.from("communities").select("id, name").eq("id", communityId).maybeSingle(),
    supabase
      .from("memberships")
      .select("role")
      .eq("community_id", communityId)
      .eq("user_id", userId),
  ]);

  const isStaff = memberships?.some((m) => m.role === "admin" || m.role === "coach");
  if (!community || !isStaff) notFound();

  const [{ data: students }, { data: raceRows }] = await Promise.all([
    supabase
      .from("students")
      .select("id, name")
      .eq("community_id", communityId)
      .eq("is_active", true)
      .order("name"),
    supabase
      .from("race_results")
      .select("id, student_id, event_name, event_date, category, position, notes, source, students(name)")
      .eq("community_id", communityId)
      .order("event_date", { ascending: false }),
  ]);

  const results: RaceResultItem[] = (raceRows ?? []).map((r) => {
    const st = Array.isArray(r.students) ? r.students[0] : r.students;
    return {
      id: r.id,
      student_id: r.student_id,
      student_name: st?.name ?? "Rider",
      event_name: r.event_name,
      event_date: r.event_date,
      category: r.category,
      position: r.position,
      notes: r.notes,
      source: (r.source as "manual" | "racepushbike") ?? "manual",
    };
  });

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-4 py-6 text-[#17211e] dark:bg-[#0f1512] dark:text-[#edf2ee] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <Link
              href={`/communities/${communityId}`}
              className="text-xs font-medium text-[#748078] hover:text-[#17211e] dark:text-[#9aa89e] dark:hover:text-[#edf2ee]"
            >
              ← Kembali ke {community.name}
            </Link>
            <h1 className="mt-1 text-2xl font-bold text-[#17211e] dark:text-[#edf2ee]">
              Riwayat Lomba & Prestasi
            </h1>
            <p className="text-sm text-[#748078] dark:text-[#9aa89e]">
              Catat hasil lomba Rider secara manual (siap disambungkan ke racepushbike.com).
            </p>
          </div>
          <ThemeToggle />
        </div>

        <RaceResultsManager
          communityId={communityId}
          userId={userId}
          students={students ?? []}
          results={results}
        />
      </div>
    </main>
  );
}
