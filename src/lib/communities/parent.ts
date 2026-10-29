import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function requireCommunityParent(communityId: string) {
  await connection();
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getClaims();
  const userId = authData?.claims.sub;

  if (!userId) redirect("/login");

  const [{ data: community }, { data: membership }] = await Promise.all([
    supabase
      .from("communities")
      .select("id, name")
      .eq("id", communityId)
      .maybeSingle(),
    supabase
      .from("memberships")
      .select("role")
      .eq("community_id", communityId)
      .eq("user_id", userId)
      .eq("role", "parent")
      .maybeSingle(),
  ]);

  if (!community || !membership) notFound();

  return { supabase, community, userId };
}
