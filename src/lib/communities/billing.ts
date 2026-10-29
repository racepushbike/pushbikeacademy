import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getTrialState, type CommunityStatus } from "@/lib/trial";

export async function requireCommunityBillingAccess(communityId: string) {
  await connection();
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getClaims();
  const userId = authData?.claims.sub;

  if (!userId) redirect("/login");

  const [{ data: community }, { data: memberships }] = await Promise.all([
    supabase
      .from("communities")
      .select("id, name, status, trial_ends_at")
      .eq("id", communityId)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select("role")
      .eq("community_id", communityId)
      .eq("user_id", userId)
      .in("role", ["admin", "parent"]),
  ]);

  if (!community || !memberships?.length) notFound();

  const isAdmin = memberships.some((membership) => membership.role === "admin");
  if (!isAdmin && !memberships.some((membership) => membership.role === "parent")) notFound();

  const trialState = getTrialState(
    community.status as CommunityStatus,
    community.trial_ends_at,
  );

  return {
    supabase,
    community,
    isAdmin,
    canWrite: isAdmin && !trialState.isReadOnly,
  };
}
