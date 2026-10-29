import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ProgressView, type ProgressLevel, type ProgressNote, type ProgressRecommendation, type ProgressResult, type ProgressStudent } from "@/components/progress-view";
import { requireCommunityParent } from "@/lib/communities/parent";

export const metadata: Metadata = {
  title: "Progres Rider | Pushbike Academy",
};

type PageProps = {
  params: Promise<{ communityId: string }>;
  searchParams: Promise<{ student?: string }>;
};

export default function ProgressPage({ params, searchParams }: PageProps) {
  return (
    <Suspense fallback={<main className="min-h-screen px-5 py-8 sm:px-8"><p className="mx-auto max-w-5xl py-16 text-sm text-muted-foreground">Memuat progres…</p></main>}>
      <ProgressContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function ProgressContent({ params, searchParams }: PageProps) {
  const [{ communityId }, query] = await Promise.all([params, searchParams]);
  const { supabase, community, userId } = await requireCommunityParent(communityId);
  const { data: studentRows, error: studentsError } = await supabase
    .from("students")
    .select("id, name, is_active, current_level_id")
    .eq("community_id", communityId)
    .eq("parent_user_id", userId)
    .order("name");

  const students: ProgressStudent[] = (studentRows ?? []).map((student) => ({
    id: student.id,
    name: student.name,
    isActive: student.is_active,
    currentLevelId: student.current_level_id,
  }));
  const selectedStudent = students.find((student) => student.id === query.student) ?? students[0] ?? null;

  let levels: ProgressLevel[] = [];
  let results: ProgressResult[] = [];
  let notes: ProgressNote[] = [];
  let recommendations: ProgressRecommendation[] = [];
  let loadError: unknown = studentsError;

  if (selectedStudent && !studentsError) {
    const { data: levelRows, error: levelsError } = await supabase
      .from("levels")
      .select("id, name, sort_order, pass_rule")
      .eq("community_id", communityId)
      .order("sort_order")
      .order("name");
    const levelIds = (levelRows ?? []).map((level) => level.id);
    const skillResult = levelIds.length > 0
      ? await supabase
        .from("skills")
        .select("id, level_id, name, sort_order")
        .eq("community_id", communityId)
        .in("level_id", levelIds)
        .order("sort_order")
        .order("name")
      : { data: [], error: null };
    const skillIds = (skillResult.data ?? []).map((skill) => skill.id);
    const indicatorResult = skillIds.length > 0
      ? await supabase
        .from("indicators")
        .select("id, skill_id, name, type, unit, direction, target, config, sort_order")
        .eq("community_id", communityId)
        .in("skill_id", skillIds)
        .order("sort_order")
        .order("name")
      : { data: [], error: null };

    const indicatorsBySkill = new Map<string, ProgressLevel["skills"][number]["indicators"]>();
    for (const indicator of indicatorResult.data ?? []) {
      const indicators = indicatorsBySkill.get(indicator.skill_id) ?? [];
      indicators.push({
        id: indicator.id,
        name: indicator.name,
        type: indicator.type,
        unit: indicator.unit,
        direction: indicator.direction,
        target: indicator.target === null ? null : Number(indicator.target),
        config: indicator.config,
      });
      indicatorsBySkill.set(indicator.skill_id, indicators);
    }

    const skillsByLevel = new Map<string, ProgressLevel["skills"]>();
    for (const skill of skillResult.data ?? []) {
      const skills = skillsByLevel.get(skill.level_id) ?? [];
      skills.push({
        id: skill.id,
        name: skill.name,
        sortOrder: skill.sort_order,
        indicators: indicatorsBySkill.get(skill.id) ?? [],
      });
      skillsByLevel.set(skill.level_id, skills);
    }

    levels = (levelRows ?? []).map((level) => ({
      id: level.id,
      name: level.name,
      sortOrder: level.sort_order,
      passRule: level.pass_rule,
      skills: skillsByLevel.get(level.id) ?? [],
    }));

    const resultPages: ProgressResult[] = [];
    const pageSize = 1000;
    for (let offset = 0; ; offset += pageSize) {
      const { data: resultRows, error: resultError } = await supabase
        .from("assessment_results")
        .select("id, indicator_id, value_num, value_text, condition_note, assessed_at")
        .eq("community_id", communityId)
        .eq("student_id", selectedStudent.id)
        .order("assessed_at")
        .order("id")
        .range(offset, offset + pageSize - 1);
      if (resultError) {
        loadError = resultError;
        break;
      }
      resultPages.push(...(resultRows ?? []).map((result) => ({
        id: result.id,
        indicatorId: result.indicator_id,
        valueNum: result.value_num === null ? null : Number(result.value_num),
        valueText: result.value_text,
        conditionNote: result.condition_note,
        assessedAt: result.assessed_at,
      })));
      if (!resultRows || resultRows.length < pageSize) break;
    }
    results = resultPages;

    const [notesResult, recommendationsResult] = await Promise.all([
      supabase
        .from("coach_notes")
        .select("id, body, created_at")
        .eq("community_id", communityId)
        .eq("student_id", selectedStudent.id)
        .eq("visible_to_parent", true)
        .order("created_at", { ascending: false }),
      supabase
        .from("exercise_recommendations")
        .select("id, exercise_id, custom_text, note, created_at")
        .eq("community_id", communityId)
        .eq("student_id", selectedStudent.id)
        .order("created_at", { ascending: false }),
    ]);
    const exerciseIds = [...new Set((recommendationsResult.data ?? [])
      .map((recommendation) => recommendation.exercise_id)
      .filter((id): id is string => Boolean(id)))];
    const exercisesResult = exerciseIds.length > 0
      ? await supabase
        .from("exercises")
        .select("id, name, description, dosage")
        .in("id", exerciseIds)
      : { data: [], error: null };
    const exerciseById = new Map((exercisesResult.data ?? []).map((exercise) => [exercise.id, exercise]));
    notes = (notesResult.data ?? []).map((note) => ({
      id: note.id,
      body: note.body,
      createdAt: note.created_at,
    }));
    recommendations = (recommendationsResult.data ?? []).map((recommendation) => {
      const exercise = recommendation.exercise_id ? exerciseById.get(recommendation.exercise_id) : undefined;
      return {
        id: recommendation.id,
        customText: recommendation.custom_text,
        note: recommendation.note,
        createdAt: recommendation.created_at,
        exercise: exercise ? {
          name: exercise.name,
          description: exercise.description,
          dosage: exercise.dosage,
        } : null,
      };
    });
    loadError = loadError || levelsError || skillResult.error || indicatorResult.error
      || notesResult.error || recommendationsResult.error || exercisesResult.error;
  }

  return (
    <main className="min-h-screen px-5 py-8 sm:px-8">
      <div className="mx-auto max-w-5xl">
        <header className="border-b border-border pb-6">
          <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href={`/communities/${communityId}`}>
            {community.name}
          </Link>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-primary">Untuk orang tua</p>
              <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">Progres Rider</h1>
            </div>
            <Link className="rounded-lg px-3 py-2 text-sm text-muted-foreground transition hover:bg-muted hover:text-foreground" href={`/communities/${communityId}`}>
              Kembali ke komunitas
            </Link>
          </div>
        </header>

        {loadError ? (
          <p className="mt-8 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            Data progres belum dapat dimuat. Coba muat ulang halaman.
          </p>
        ) : (
          <section className="mt-8">
            <ProgressView communityId={communityId} levels={levels} notes={notes} recommendations={recommendations} results={results} selectedStudent={selectedStudent} students={students} />
          </section>
        )}
      </div>
    </main>
  );
}
