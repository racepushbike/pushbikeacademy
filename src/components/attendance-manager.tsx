"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type AttendanceStatus = "present" | "excused" | "sick" | "absent";

export type AttendanceStudent = {
  id: string;
  name: string;
  is_active: boolean;
};

export type AttendanceRecord = {
  studentId: string;
  status: AttendanceStatus;
};

type AttendanceManagerProps = {
  communityId: string;
  classId: string;
  date: string;
  sessionId: string | null;
  students: AttendanceStudent[];
  attendance: AttendanceRecord[];
  canWrite: boolean;
};

const statusOptions: { value: AttendanceStatus; label: string }[] = [
  { value: "present", label: "Hadir" },
  { value: "excused", label: "Izin" },
  { value: "sick", label: "Sakit" },
  { value: "absent", label: "Alpa" },
];

export function AttendanceManager({
  communityId,
  classId,
  date,
  sessionId,
  students,
  attendance,
  canWrite,
}: AttendanceManagerProps) {
  const router = useRouter();
  const savedStatusByStudent = useMemo(
    () => new Map(attendance.map((record) => [record.studentId, record.status])),
    [attendance],
  );
  const [statuses, setStatuses] = useState<Record<string, AttendanceStatus | "">>(() =>
    Object.fromEntries(attendance.map((record) => [record.studentId, record.status])),
  );
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const markedCount = Object.values(statuses).filter(Boolean).length;

  async function saveAttendance() {
    setErrorMessage("");
    setMessage("");
    setIsSaving(true);

    try {
      const supabase = createClient();
      const { data: session, error: sessionError } = await supabase
        .from("sessions")
        .upsert(
          { community_id: communityId, class_id: classId, session_date: date },
          { onConflict: "class_id,session_date" },
        )
        .select("id")
        .single();

      if (sessionError || !session) {
        setErrorMessage("Pertemuan belum berhasil disimpan. Coba lagi saat koneksi stabil.");
        return;
      }

      const markedRows = students.flatMap((student) => {
        const status = statuses[student.id];
        return status
          ? [{ community_id: communityId, session_id: session.id, student_id: student.id, status }]
          : [];
      });
      const clearIds = students
        .filter((student) => !statuses[student.id] && savedStatusByStudent.has(student.id))
        .map((student) => student.id);

      if (markedRows.length > 0) {
        const { error } = await supabase
          .from("attendances")
          .upsert(markedRows, { onConflict: "session_id,student_id" });
        if (error) {
          setErrorMessage("Catatan absensi belum berhasil disimpan. Coba lagi saat koneksi stabil.");
          return;
        }
      }

      if (clearIds.length > 0) {
        const { error } = await supabase
          .from("attendances")
          .delete()
          .eq("community_id", communityId)
          .eq("session_id", session.id)
          .in("student_id", clearIds);
        if (error) {
          setErrorMessage("Sebagian perubahan tersimpan, tetapi catatan yang dikosongkan belum terhapus. Muat ulang lalu coba lagi.");
          return;
        }
      }

      setMessage("Absensi tersimpan.");
      router.refresh();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa jaringan, lalu coba simpan lagi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <section className="mt-8">
      {!canWrite && (
        <p className="mb-5 rounded-xl border border-amber-300/60 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-950 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-100">
          Komunitas dalam mode baca saja. Absensi ini hanya bisa dilihat.
        </p>
      )}

      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Daftar peserta</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {markedCount} dari {students.length} peserta sudah dicatat. Yang kosong belum dicatat.
          </p>
        </div>
        <button
          className="h-11 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!canWrite || isSaving || students.length === 0 || (!sessionId && markedCount === 0)}
          onClick={saveAttendance}
          type="button"
        >
          {isSaving ? "Menyimpan…" : "Simpan absensi"}
        </button>
      </div>

      {students.length > 0 ? (
        <div className="space-y-3">
          {students.map((student) => (
            <label className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between" key={student.id}>
              <span className="font-medium">
                {student.name}
                {!student.is_active && <span className="ml-2 text-xs font-normal text-muted-foreground">Nonaktif</span>}
              </span>
              <select
                className="h-11 w-full rounded-xl border border-input bg-background px-3 text-sm sm:max-w-xs"
                disabled={!canWrite || isSaving}
                onChange={(event) => setStatuses((current) => ({
                  ...current,
                  [student.id]: event.target.value as AttendanceStatus | "",
                }))}
                value={statuses[student.id] ?? ""}
              >
                <option value="">Belum dicatat</option>
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
          ))}
        </div>
      ) : (
        <div className="rounded-2xl border border-dashed border-border bg-card p-8 text-center">
          <p className="font-medium">Belum ada peserta di kelas ini</p>
          <p className="mt-1 text-sm text-muted-foreground">Admin perlu mendaftarkan peserta ke kelas terlebih dahulu.</p>
        </div>
      )}

      {errorMessage && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}
      {message && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
          {message}
        </p>
      )}
    </section>
  );
}
