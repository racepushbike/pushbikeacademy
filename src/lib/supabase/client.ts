import { createBrowserClient } from "@supabase/ssr";
import { getSupabaseConfig } from "./config";

export function createClient() {
  const { url, key } = getSupabaseConfig();
  // The callback page processes OAuth and email verification URLs itself.
  // Disable automatic URL handling so a PKCE code is not exchanged twice.
  return createBrowserClient(url, key, {
    auth: { detectSessionInUrl: false },
  });
}
