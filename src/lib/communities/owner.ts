import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Menentukan apakah userId adalah owner / admin utama komunitas
 * (anggota dengan peran 'admin' paling awal berdasarkan created_at).
 */
export async function isCommunityOwner(
  supabase: SupabaseClient,
  communityId: string,
  userId: string,
): Promise<boolean> {
  const { data } = await supabase
    .from("memberships")
    .select("user_id")
    .eq("community_id", communityId)
    .eq("role", "admin")
    .order("created_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  return data?.user_id === userId;
}
