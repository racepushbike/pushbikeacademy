import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CurriculumManager, type CurriculumLevel, type CurriculumSkill } from "@/components/curriculum-manager";
import { requireCommunityAdmin } from "@/lib/communities/admin";

export const metadata: Metadata = {
  title: "Kurikulum | Pushbike Academy",
};

export default function CurriculumPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 py-8 sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat kurikulum…</p></main>}>
      <CurriculumContent params={params} />
    </Suspense>
  );
}

async function CurriculumContent({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  const { communityId } = await params;
  const { supabase, community, canWrite } = await requireCommunityAdmin(communityId);
  const { data: levelRows, error: levelsError } = await supabase
    .from("levels")
    .select("id, name, sort_order")
    .eq("community_id", communityId)
    .order("sort_order")
    .order("name");

  const levelIds = (levelRows ?? []).map((level) => level.id);
  const skillsResult = levelIds.length > 0
    ? await supabase
      .from("skills")
      .select("id, level_id, name, sort_order")
      .eq("community_id", communityId)
      .in("level_id", levelIds)
      .order("sort_order")
      .order("name")
    : { data: [], error: null };

  const skillIds = (skillsResult.data ?? []).map((skill) => skill.id);
  const indicatorsResult = skillIds.length > 0
    ? await supabase
      .from("indicators")
      .select("id, skill_id, name, type, unit, direction, target, config, sort_order")
      .eq("community_id", communityId)
      .in("skill_id", skillIds)
      .order("sort_order")
      .order("name")
    : { data: [], error: null };

  const skillsByLevel = new Map<string, CurriculumSkill[]>();
  for (const skill of skillsResult.data ?? []) {
    const indicators = (indicatorsResult.data ?? [])
      .filter((indicator) => indicator.skill_id === skill.id)
      .map((indicator) => ({
        id: indicator.id,
        name: indicator.name,
        type: indicator.type,
        unit: indicator.unit,
        direction: indicator.direction,
        target: indicator.target === null ? null : Number(indicator.target),
        config: indicator.config,
        sort_order: indicator.sort_order,
      }));

    const levelSkills = skillsByLevel.get(skill.level_id) ?? [];
    levelSkills.push({ id: skill.id, name: skill.name, sort_order: skill.sort_order, indicators });
    skillsByLevel.set(skill.level_id, levelSkills);
  }

  const levels: CurriculumLevel[] = (levelRows ?? []).map((level) => ({
    id: level.id,
    name: level.name,
    sort_order: level.sort_order,
    skills: skillsByLevel.get(level.id) ?? [],
  }));
  const loadError = levelsError || skillsResult.error || indicatorsResult.error;

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="border-b border-border pb-6">
          <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href={`/communities/${communityId}`}>
            {community.name}
          </Link>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary">Pengaturan komunitas</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Kurikulum</h1>
            </div>
            <Link className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href={`/communities/${communityId}`}>
              Kembali ke komunitas
            </Link>
          </div>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
            Susun kurikulum komunitas dalam urutan level, skill, dan indikator penilaian.
          </p>
        </header>

        {!canWrite && (
          <p className="mt-6 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
            Komunitas dalam mode baca saja. Kurikulum tetap bisa dilihat.
          </p>
        )}

        {loadError ? (
          <p className="mt-8 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Data kurikulum belum dapat dimuat. Coba muat ulang halaman.
          </p>
        ) : (
          <section className="mt-8">
            <CurriculumManager canWrite={canWrite} communityId={communityId} levels={levels} />
          </section>
        )}
      </div>
    </main>
  );
}
