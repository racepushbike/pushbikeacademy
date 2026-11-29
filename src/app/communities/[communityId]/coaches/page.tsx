import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { connection } from "next/server";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Rekap Coach | Pushbike Academy Indonesia",
};

export default function CoachesSummaryPage({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-[#fbfaf7] px-4 py-6 text-[#748078] sm:px-8 sm:py-8">
          <p className="mx-auto max-w-5xl py-16 text-sm">Memuat rekap coach…</p>
        </main>
      }
    >
      <CoachesSummaryContent params={params} />
    </Suspense>
  );
}

async function CoachesSummaryContent({
  params,
}: {
  params: Promise<{ communityId: string }>;
}) {
  await connection();
  const { communityId } = await params;
  const supabase = await createClient();
  const { data: authData } = await supabase.auth.getClaims();
  const userId = authData?.claims.sub;
  if (!userId) redirect("/login");

  const [{ data: community }, { data: membership }] = await Promise.all([
    supabase.from("communities").select("id, name").eq("id", communityId).maybeSingle(),
    supabase
      .from("memberships")
      .select("role")
      .eq("community_id", communityId)
      .eq("user_id", userId)
      .eq("role", "admin")
      .maybeSingle(),
  ]);

  if (!community || !membership) notFound();

  const [{ data: coachMembers }, { data: classes }, { data: sessions }] = await Promise.all([
    supabase
      .from("memberships")
      .select("user_id, profiles(full_name, phone)")
      .eq("community_id", communityId)
      .eq("role", "coach"),
    supabase
      .from("classes")
      .select("id, name, coach_user_id")
      .eq("community_id", communityId),
    supabase
      .from("sessions")
      .select("id, class_id, session_date, actual_coach_user_id")
      .eq("community_id", communityId)
      .order("session_date", { ascending: false }),
  ]);

  const classCoachMap = new Map<string, string | null>(
    (classes ?? []).map((c) => [c.id, c.coach_user_id])
  );
  const classNameMap = new Map<string, string>(
    (classes ?? []).map((c) => [c.id, c.name])
  );

  const sessionCountByCoach = new Map<string, number>();
  const substituteCountByCoach = new Map<string, number>();

  for (const s of sessions ?? []) {
    const defaultCoach = classCoachMap.get(s.class_id) ?? null;
    const effectiveCoach = s.actual_coach_user_id ?? defaultCoach;
    if (effectiveCoach) {
      sessionCountByCoach.set(
        effectiveCoach,
        (sessionCountByCoach.get(effectiveCoach) ?? 0) + 1
      );
      if (s.actual_coach_user_id && s.actual_coach_user_id !== defaultCoach) {
        substituteCountByCoach.set(
          effectiveCoach,
          (substituteCountByCoach.get(effectiveCoach) ?? 0) + 1
        );
      }
    }
  }

  return (
    <main className="min-h-screen bg-[#fbfaf7] px-4 py-6 text-[#17211e] sm:px-8 sm:py-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div>
          <Link
            href={`/communities/${communityId}`}
            className="text-xs font-medium text-[#748078] hover:text-[#17211e]"
          >
            ← Kembali ke {community.name}
          </Link>
          <h1 className="mt-1 text-2xl font-bold text-[#17211e]">
            Rekap Mengajar Coach
          </h1>
          <p className="text-sm text-[#748078]">
            Jumlah pertemuan yang diampu masing-masing coach, termasuk sesi sebagai coach pengganti.
          </p>
        </div>

        {!coachMembers || coachMembers.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#dcd8cf] bg-white p-6 text-sm text-[#748078]">
            Belum ada coach terdaftar di komunitas ini.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {coachMembers.map((m) => {
              const prof = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
              const total = sessionCountByCoach.get(m.user_id) ?? 0;
              const subs = substituteCountByCoach.get(m.user_id) ?? 0;
              return (
                <div
                  key={m.user_id}
                  className="rounded-2xl border border-[#e5e2db] bg-white p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h2 className="font-semibold text-[#17211e]">
                        {prof?.full_name || "Coach"}
                      </h2>
                      <p className="text-xs text-[#748078]">{prof?.phone || "-"}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-bold text-[#17211e]">{total}</p>
                      <p className="text-[11px] text-[#748078]">total sesi</p>
                    </div>
                  </div>
                  {subs > 0 && (
                    <p className="mt-2 text-xs text-[#356389]">
                      Termasuk {subs} sesi sebagai coach pengganti
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <section className="space-y-2">
          <h2 className="text-sm font-semibold text-[#17211e]">
            10 Pertemuan Terakhir
          </h2>
          <div className="space-y-2">
            {(sessions ?? []).slice(0, 10).map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#e5e2db] bg-white px-4 py-2.5 text-xs"
              >
                <span className="font-medium text-[#17211e]">
                  {classNameMap.get(s.class_id) ?? "Kelas"}
                </span>
                <span className="text-[#748078]">{s.session_date}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
