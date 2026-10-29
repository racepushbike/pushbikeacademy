"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type ProgressAutoRefreshProps = {
  communityId: string;
  studentId: string;
  latestResult: {
    id: string;
    valueNum: number | null;
    valueText: string | null;
    conditionNote: string | null;
    assessedAt: string;
  } | null;
};

export function ProgressAutoRefresh({ communityId, studentId, latestResult }: ProgressAutoRefreshProps) {
  const router = useRouter();
  const latestFingerprint = JSON.stringify(latestResult);
  const knownFingerprint = useRef(latestFingerprint);

  useEffect(() => {
    knownFingerprint.current = latestFingerprint;
  }, [latestFingerprint]);

  useEffect(() => {
    let isChecking = false;
    const intervalId = window.setInterval(async () => {
      if (isChecking) return;
      isChecking = true;
      try {
        const { data, error } = await createClient()
          .from("assessment_results")
          .select("id, value_num, value_text, condition_note, assessed_at")
          .eq("community_id", communityId)
          .eq("student_id", studentId)
          .order("assessed_at", { ascending: false })
          .order("id", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) return;
        const fingerprint = JSON.stringify(data ? {
          id: data.id,
          valueNum: data.value_num === null ? null : Number(data.value_num),
          valueText: data.value_text,
          conditionNote: data.condition_note,
          assessedAt: data.assessed_at,
        } : null);
        if (fingerprint !== knownFingerprint.current) {
          knownFingerprint.current = fingerprint;
          router.refresh();
        }
      } catch {
        // A later poll can retry when the network is available.
      } finally {
        isChecking = false;
      }
    }, 15_000);

    return () => window.clearInterval(intervalId);
  }, [communityId, latestFingerprint, router, studentId]);

  return null;
}
