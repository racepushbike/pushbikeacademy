import { headers } from "next/headers";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/config";

export type CommunityMemberRole = "coach" | "parent";

export async function sendMemberActivationLink(
  email: string,
  communityId: string,
  role: CommunityMemberRole,
) {
  const emailRedirectTo = await getMemberActivationRedirect(communityId, role);
  if (!emailRedirectTo) return false;

  const { url, key } = getSupabaseConfig();
  const authClient = createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
  const { error } = await authClient.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo },
  });
  return !error;
}

export async function getMemberActivationRedirect(
  communityId: string,
  role: CommunityMemberRole,
) {
  const requestOrigin = (await headers()).get("origin");
  let origin: string;
  try {
    const parsedOrigin = new URL(requestOrigin ?? "");
    if (parsedOrigin.protocol !== "https:" && parsedOrigin.protocol !== "http:") throw new Error();
    origin = parsedOrigin.origin;
  } catch {
    return null;
  }

  const destination = role === "parent"
    ? `/communities/${communityId}/progress`
    : `/communities/${communityId}`;
  const next = `/auth/set-password?next=${encodeURIComponent(destination)}`;
  return `${origin}/auth/callback?next=${encodeURIComponent(next)}`;
}
