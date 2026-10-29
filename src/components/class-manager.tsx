"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export type CoachOption = {
  id: string;
  name: string;
};

export type StudentOption = {
  id: string;
  name: string;
  is_active: boolean;
};

export type ClassRecord = {
  id: string;
  name: string;
  schedule: string | null;
  location: string | null;
  capacity: number | null;
  coach_user_id: string | null;
};

export type EnrollmentRecord = {
  class_id: string;
  student_id: string;
};

type ClassManagerProps = {
  communityId: string;
  classes: ClassRecord[];
  coaches: CoachOption[];
  students: StudentOption[];
  enrollments: EnrollmentRecord[];
  canWrite: boolean;
};

type ClassFormProps = {
  communityId: string;
  coaches: CoachOption[];
  canWrite: boolean;
  onCreated: () => void;
};

function ClassForm({ communityId, coaches, canWrite, onCreated }: ClassFormProps) {
  const [name, setName] = useState("");
  const [schedule, setSchedule] = useState("");
  const [location, setLocation] = useState("");
  const [capacity, setCapacity] = useState("");
  const [coachUserId, setCoachUserId] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
      const { error } = await createClient()
        .from("classes")
        .insert({
          community_id: communityId,
          name: name.trim(),
          schedule: schedule.trim() || null,
          location: location.trim() || null,
          capacity: capacity ? Number(capacity) : null,
          coach_user_id: coachUserId || null,
        });

      if (error) {
        setErrorMessage("Kelas belum berhasil dibuat. Periksa kembali data kelas dan pelatih.");
        return;
      }

      setName("");
      setSchedule("");
      setLocation("");
      setCapacity("");
      setCoachUserId("");
      onCreated();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa pengaturan Supabase, lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="rounded-2xl border border-border bg-card p-5 sm:p-6" onSubmit={handleSubmit}>
      <h2 className="font-semibold">Buat kelas</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2 text-sm font-medium">
          Nama kelas
          <input
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            maxLength={100}
            minLength={1}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Pelatih
          <select
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting || coaches.length === 0}
            onChange={(event) => setCoachUserId(event.target.value)}
            required
            value={coachUserId}
          >
            <option value="">Pilih pelatih</option>
            {coaches.map((coach) => (
              <option key={coach.id} value={coach.id}>{coach.name}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Jadwal <span className="font-normal text-muted-foreground">(opsional)</span>
          <input
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            maxLength={160}
            onChange={(event) => setSchedule(event.target.value)}
            placeholder="Contoh: Sabtu, pukul 08.00"
            value={schedule}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Lokasi <span className="font-normal text-muted-foreground">(opsional)</span>
          <input
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            maxLength={160}
            onChange={(event) => setLocation(event.target.value)}
            value={location}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium sm:col-span-2">
          Kapasitas <span className="font-normal text-muted-foreground">(opsional)</span>
          <input
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            min={1}
            max={500}
            onChange={(event) => setCapacity(event.target.value)}
            type="number"
            value={capacity}
          />
        </label>
      </div>

      {coaches.length === 0 && (
        <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">
          Tautkan akun pelatih yang sudah terdaftar di formulir di atas sebelum membuat kelas.
        </p>
      )}
      {errorMessage && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <button
        className="mt-5 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={!canWrite || isSubmitting || coaches.length === 0}
        type="submit"
      >
        {isSubmitting ? "Menyimpan…" : "Buat kelas"}
      </button>
    </form>
  );
}

type ClassRosterProps = {
  communityId: string;
  classId: string;
  students: StudentOption[];
  enrolledStudentIds: string[];
  canWrite: boolean;
};

function ClassRoster({ communityId, classId, students, enrolledStudentIds, canWrite }: ClassRosterProps) {
  const router = useRouter();
  const [selectedIds, setSelectedIds] = useState(() => new Set(enrolledStudentIds));
  const [pendingIds, setPendingIds] = useState(() => new Set<string>());
  const [errorMessage, setErrorMessage] = useState("");

  async function setEnrollment(studentId: string, shouldEnroll: boolean) {
    setErrorMessage("");
    setPendingIds((current) => new Set(current).add(studentId));

    try {
      const supabase = createClient();
      const result = shouldEnroll
        ? await supabase.from("enrollments").insert({
          community_id: communityId,
          class_id: classId,
          student_id: studentId,
        })
        : await supabase
          .from("enrollments")
          .delete()
          .eq("community_id", communityId)
          .eq("class_id", classId)
          .eq("student_id", studentId);

      if (result.error) {
        setErrorMessage("Pendaftaran peserta ke kelas belum berhasil. Coba lagi.");
        return;
      }

      setSelectedIds((current) => {
        const next = new Set(current);
        if (shouldEnroll) next.add(studentId);
        else next.delete(studentId);
        return next;
      });
      router.refresh();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa pengaturan Supabase, lalu coba lagi.");
    } finally {
      setPendingIds((current) => {
        const next = new Set(current);
        next.delete(studentId);
        return next;
      });
    }
  }

  return (
    <details className="mt-5 border-t border-border pt-4">
      <summary className="cursor-pointer text-sm font-medium">
        Peserta kelas ({selectedIds.size})
      </summary>
      {students.length > 0 ? (
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {students.map((student) => {
            const isEnrolled = selectedIds.has(student.id);
            return (
              <label className={`flex min-h-11 items-center gap-3 rounded-xl border border-border px-3 py-2 text-sm ${!student.is_active ? "text-muted-foreground" : ""}`} key={student.id}>
                <input
                  checked={isEnrolled}
                  disabled={!canWrite || pendingIds.has(student.id) || (!student.is_active && !isEnrolled)}
                  onChange={(event) => setEnrollment(student.id, event.target.checked)}
                  type="checkbox"
                />
                <span className="min-w-0 flex-1 truncate">{student.name}</span>
                {!student.is_active && <span className="text-xs">Nonaktif</span>}
              </label>
            );
          })}
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">Tambahkan peserta terlebih dahulu untuk mengisi kelas.</p>
      )}
      {errorMessage && (
        <p aria-live="polite" className="mt-3 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}
    </details>
  );
}

export function ClassManager({
  communityId,
  classes,
  coaches,
  students,
  enrollments,
  canWrite,
}: ClassManagerProps) {
  const router = useRouter();
  const coachNames = new Map(coaches.map((coach) => [coach.id, coach.name]));
  const enrollmentByClass = new Map<string, string[]>();
  for (const enrollment of enrollments) {
    const studentIds = enrollmentByClass.get(enrollment.class_id) ?? [];
    studentIds.push(enrollment.student_id);
    enrollmentByClass.set(enrollment.class_id, studentIds);
  }

  return (
    <div className="space-y-8">
      {canWrite && (
        <ClassForm
          canWrite={canWrite}
          coaches={coaches}
          communityId={communityId}
          onCreated={() => router.refresh()}
        />
      )}

      <section aria-labelledby="class-list-heading">
        <div>
          <h2 className="text-lg font-semibold" id="class-list-heading">Daftar kelas</h2>
          <p className="mt-1 text-sm text-muted-foreground">{classes.length} kelas</p>
        </div>

        {classes.length > 0 ? (
          <div className="mt-4 space-y-3">
            {classes.map((classRecord) => (
              <article className="rounded-2xl border border-border bg-card p-5 sm:p-6" key={classRecord.id}>
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h3 className="font-semibold">{classRecord.name}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Pelatih: {classRecord.coach_user_id ? coachNames.get(classRecord.coach_user_id) ?? "Akun tertaut" : "Belum ditautkan"}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {classRecord.schedule && <span>{classRecord.schedule}</span>}
                      {classRecord.location && <span>{classRecord.location}</span>}
                      {classRecord.capacity && <span>Kapasitas {classRecord.capacity}</span>}
                    </div>
                  </div>
                </div>
                <ClassRoster
                  canWrite={canWrite}
                  classId={classRecord.id}
                  communityId={communityId}
                  enrolledStudentIds={enrollmentByClass.get(classRecord.id) ?? []}
                  key={`${classRecord.id}:${(enrollmentByClass.get(classRecord.id) ?? []).slice().sort().join(",")}`}
                  students={students}
                />
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <p className="font-medium">Belum ada kelas</p>
            <p className="mt-1 text-sm text-muted-foreground">Tautkan pelatih, lalu buat kelas pertama.</p>
          </div>
        )}
      </section>
    </div>
  );
}
