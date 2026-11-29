import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";
import { getSafeNextPath } from "@/lib/auth/redirect";
import { getSupabaseConfig } from "./config";

export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });
  const { url, key } = getSupabaseConfig();

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => {
          response.cookies.set(name, value, options);
        });
      },
    },
  });

  const { data: claimsData } = await supabase.auth.getClaims();
  const userId = claimsData?.claims.sub;
  const pathname = request.nextUrl.pathname;
  if (userId && requiresProfileCompletion(pathname)) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("full_name, phone")
      .eq("id", userId)
      .maybeSingle();

    if (!profile?.full_name?.trim() || !profile.phone?.trim()) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/complete-profile";
      redirectUrl.search = "";
      redirectUrl.searchParams.set(
        "next",
        getSafeNextPath(`${request.nextUrl.pathname}${request.nextUrl.search}`),
      );
      const redirectResponse = NextResponse.redirect(redirectUrl);
      response.cookies.getAll().forEach((cookie) => redirectResponse.cookies.set(cookie));
      return redirectResponse;
    }
  }

  return response;
}

function requiresProfileCompletion(pathname: string) {
  return pathname === "/dashboard"
    || pathname.startsWith("/dashboard/")
    || pathname.startsWith("/communities/")
    || pathname === "/platform"
    || pathname.startsWith("/platform/");
}
