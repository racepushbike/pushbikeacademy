import type { createClient } from "@/lib/supabase/server";

export type IndicatorType = "score" | "checklist" | "rubric" | "measured";
export type IndicatorDirection = "higher_better" | "lower_better";

export type CurriculumIndicator = {
  id: string;
  name: string;
  type: IndicatorType;
  unit: string | null;
  direction: IndicatorDirection;
  target: number | null;
  config: unknown;
  sort_order: number;
  is_archived: boolean;
};

export type CurriculumSkill = {
  id: string;
  name: string;
  sort_order: number;
  indicators: CurriculumIndicator[];
};

export type CurriculumLevel = {
  id: string;
  name: string;
  sort_order: number;
  pass_rule: unknown;
  skills: CurriculumSkill[];
};

type ServerSupabaseClient = Awaited<ReturnType<typeof createClient>>;

export async function loadCurriculumTree(supabase: ServerSupabaseClient, communityId: string | null, curriculumId?: string | null) {
  const levelsQuery = supabase
    .from("levels")
    .select("id, name, sort_order, pass_rule")
    .order("sort_order")
    .order("name");
  const levelsResult = communityId === null
    ? await levelsQuery.is("community_id", null)
    : await (curriculumId
      ? levelsQuery.eq("community_id", communityId).eq("curriculum_id", curriculumId)
      : levelsQuery.eq("community_id", communityId));
  const levelIds = (levelsResult.data ?? []).map((level) => level.id);

  const skillsQuery = levelIds.length > 0
    ? supabase
      .from("skills")
      .select("id, level_id, name, sort_order")
      .in("level_id", levelIds)
      .order("sort_order")
      .order("name")
    : null;
  const skillsResult = skillsQuery
    ? communityId === null
      ? await skillsQuery.is("community_id", null)
      : await skillsQuery.eq("community_id", communityId)
    : { data: [], error: null };
  const skillIds = (skillsResult.data ?? []).map((skill) => skill.id);

  const indicatorsQuery = skillIds.length > 0
    ? supabase
      .from("indicators")
      .select("id, skill_id, name, type, unit, direction, target, config, sort_order, is_archived")
      .in("skill_id", skillIds)
      .order("sort_order")
      .order("name")
    : null;
  const indicatorsResult = indicatorsQuery
    ? communityId === null
      ? await indicatorsQuery.is("community_id", null)
      : await indicatorsQuery.eq("community_id", communityId)
    : { data: [], error: null };

  const indicatorsBySkill = new Map<string, CurriculumIndicator[]>();
  for (const indicator of indicatorsResult.data ?? []) {
    const indicators = indicatorsBySkill.get(indicator.skill_id) ?? [];
    indicators.push({
      id: indicator.id,
      name: indicator.name,
      type: indicator.type,
      unit: indicator.unit,
      direction: indicator.direction,
      target: indicator.target === null ? null : Number(indicator.target),
      config: indicator.config,
      sort_order: indicator.sort_order,
      is_archived: indicator.is_archived,
    });
    indicatorsBySkill.set(indicator.skill_id, indicators);
  }

  const skillsByLevel = new Map<string, CurriculumSkill[]>();
  for (const skill of skillsResult.data ?? []) {
    const skills = skillsByLevel.get(skill.level_id) ?? [];
    skills.push({
      id: skill.id,
      name: skill.name,
      sort_order: skill.sort_order,
      indicators: indicatorsBySkill.get(skill.id) ?? [],
    });
    skillsByLevel.set(skill.level_id, skills);
  }

  return {
    levels: (levelsResult.data ?? []).map((level) => ({
      id: level.id,
      name: level.name,
      sort_order: level.sort_order,
      pass_rule: level.pass_rule,
      skills: skillsByLevel.get(level.id) ?? [],
    })) satisfies CurriculumLevel[],
    error: levelsResult.error || skillsResult.error || indicatorsResult.error,
  };
}
