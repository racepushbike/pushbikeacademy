import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { StudentManager, type ParentOption, type StudentRecord } from "@/components/student-manager";
import { requireCommunityAdmin } from "@/lib/communities/admin";

export const metadata: Metadata = {
  title: "Rider | Pushbike Academy Indonesia",
};

export default function StudentsPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  return (
    <Suspense fallback={<main className="community-theme min-h-screen bg-background px-5 py-8 text-foreground sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat Rider…</p></main>}>
      <StudentsContent params={params} />
    </Suspense>
  );
}

async function StudentsContent({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  const { communityId } = await params;
  const { supabase, community, canWrite } = await requireCommunityAdmin(communityId);
  const [{ data: students, error: studentsError }, { data: parentMemberships, error: parentsError }] = await Promise.all([
    supabase
      .from("students")
      .select("id, name, birth_date, parent_user_id, is_active")
      .eq("community_id", communityId)
      .order("name"),
    supabase
      .from("memberships")
      .select("user_id")
      .eq("community_id", communityId)
      .eq("role", "parent"),
  ]);

  const parentIds = parentMemberships?.map((membership) => membership.user_id) ?? [];
  const { data: parentProfiles } = parentIds.length > 0
    ? await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", parentIds)
      .order("full_name")
    : { data: [] };

  const parentOptions: ParentOption[] = (parentProfiles ?? []).map((profile) => ({
    id: profile.id,
    name: profile.full_name || "Orang tua",
  }));
  const studentRecords: StudentRecord[] = students ?? [];
  const loadError = studentsError || parentsError;

  return (
    <main className="community-theme min-h-screen bg-background px-5 py-8 text-foreground sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="border-b border-border pb-6">
          <div className="flex items-center justify-between gap-3">
            <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href={`/communities/${communityId}`}>
              {community.name}
            </Link>
            <ThemeToggle />
          </div>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary">Operasional komunitas</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Rider</h1>
            </div>
            <Link className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href={`/communities/${communityId}`}>
              Kembali ke komunitas
            </Link>
          </div>
        </header>

        {!canWrite && (
          <p className="mt-6 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            Komunitas dalam mode baca saja. Data Rider tetap bisa dilihat.
          </p>
        )}

        {loadError ? (
          <p className="mt-8 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Data Rider belum dapat dimuat. Coba muat ulang halaman.
          </p>
        ) : (
          <section className="mt-8 space-y-6">
            <StudentManager
              canWrite={canWrite}
              communityId={communityId}
              parents={parentOptions}
              students={studentRecords}
            />
          </section>
        )}
      </div>
    </main>
  );
}
