import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CommunityMemberLinkForm } from "@/components/community-member-link-form";
import { StudentManager, type ParentOption, type StudentRecord } from "@/components/student-manager";
import { requireCommunityAdmin } from "@/lib/communities/admin";

export const metadata: Metadata = {
  title: "Peserta | Pushbike Academy",
};

export default function StudentsPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 py-8 sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat peserta…</p></main>}>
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
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="border-b border-border pb-6">
          <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href={`/communities/${communityId}`}>
            {community.name}
          </Link>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary">Operasional komunitas</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Peserta</h1>
            </div>
            <Link className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href={`/communities/${communityId}`}>
              Kembali ke komunitas
            </Link>
          </div>
        </header>

        {!canWrite && (
          <p className="mt-6 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            Komunitas dalam mode baca saja. Data peserta tetap bisa dilihat.
          </p>
        )}

        {loadError ? (
          <p className="mt-8 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Data peserta belum dapat dimuat. Coba muat ulang halaman.
          </p>
        ) : (
          <section className="mt-8 space-y-6">
            {canWrite && (
              <CommunityMemberLinkForm canWrite={canWrite} communityId={communityId} role="parent" />
            )}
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
