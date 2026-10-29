"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export type StudentRecord = {
  id: string;
  name: string;
  birth_date: string | null;
  parent_user_id: string | null;
  is_active: boolean;
};

export type ParentOption = {
  id: string;
  name: string;
};

type StudentManagerProps = {
  communityId: string;
  students: StudentRecord[];
  parents: ParentOption[];
  canWrite: boolean;
};

type StudentFormProps = {
  communityId: string;
  parents: ParentOption[];
  canWrite: boolean;
  student?: StudentRecord;
  onCancel?: () => void;
  onSaved: () => void;
};

function StudentForm({
  communityId,
  parents,
  canWrite,
  student,
  onCancel,
  onSaved,
}: StudentFormProps) {
  const [name, setName] = useState(student?.name ?? "");
  const [birthDate, setBirthDate] = useState(student?.birth_date ?? "");
  const [parentUserId, setParentUserId] = useState(student?.parent_user_id ?? "");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const isEditing = Boolean(student);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    const supabase = createClient();
    const values = {
      name: name.trim(),
      birth_date: birthDate || null,
      parent_user_id: parentUserId || null,
    };

    try {
      const result = student
        ? await supabase
          .from("students")
          .update(values)
          .eq("community_id", communityId)
          .eq("id", student.id)
        : await supabase
          .from("students")
          .insert({ ...values, community_id: communityId });

      if (result.error) {
        setErrorMessage("Data peserta belum berhasil disimpan. Periksa nama dan akun orang tua.");
        return;
      }

      setName("");
      setBirthDate("");
      setParentUserId("");
      onSaved();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa pengaturan Supabase, lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="rounded-2xl border border-border bg-card p-5 sm:p-6" onSubmit={handleSubmit}>
      <h2 className="font-semibold">{isEditing ? "Ubah data peserta" : "Tambah peserta"}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2 text-sm font-medium">
          Nama peserta
          <input
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            maxLength={120}
            minLength={1}
            onChange={(event) => setName(event.target.value)}
            required
            value={name}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Tanggal lahir <span className="font-normal text-muted-foreground">(opsional)</span>
          <input
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            onChange={(event) => setBirthDate(event.target.value)}
            type="date"
            value={birthDate}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium sm:col-span-2">
          Akun orang tua <span className="font-normal text-muted-foreground">(opsional)</span>
          <select
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            onChange={(event) => setParentUserId(event.target.value)}
            value={parentUserId}
          >
            <option value="">Belum ditautkan</option>
            {parents.map((parent) => (
              <option key={parent.id} value={parent.id}>{parent.name}</option>
            ))}
          </select>
          {parents.length === 0 && (
            <span className="block text-xs font-normal text-muted-foreground">
              Tautkan akun orang tua yang sudah terdaftar melalui formulir di atas.
            </span>
          )}
        </label>
      </div>

      {errorMessage && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!canWrite || isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Menyimpan…" : isEditing ? "Simpan perubahan" : "Tambah peserta"}
        </button>
        {onCancel && (
          <button
            className="inline-flex h-10 items-center justify-center rounded-xl border border-border px-4 text-sm font-medium transition hover:bg-muted"
            onClick={onCancel}
            type="button"
          >
            Batal
          </button>
        )}
      </div>
    </form>
  );
}

export function StudentManager({ communityId, students, parents, canWrite }: StudentManagerProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isUpdatingId, setIsUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const parentNames = new Map(parents.map((parent) => [parent.id, parent.name]));

  async function setActive(student: StudentRecord) {
    const nextActiveState = !student.is_active;
    if (student.is_active && !window.confirm("Nonaktifkan peserta? Data dan riwayatnya tetap tersimpan.")) return;

    setErrorMessage("");
    setIsUpdatingId(student.id);
    try {
      const { error } = await createClient()
        .from("students")
        .update({ is_active: nextActiveState })
        .eq("community_id", communityId)
        .eq("id", student.id);

      if (error) {
        setErrorMessage("Status peserta belum berhasil diubah. Coba lagi.");
        return;
      }

      router.refresh();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa pengaturan Supabase, lalu coba lagi.");
    } finally {
      setIsUpdatingId(null);
    }
  }

  return (
    <div className="space-y-8">
      {canWrite && (
        <StudentForm
          canWrite={canWrite}
          communityId={communityId}
          onSaved={() => router.refresh()}
          parents={parents}
        />
      )}

      <section aria-labelledby="student-list-heading">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold" id="student-list-heading">Daftar peserta</h2>
            <p className="mt-1 text-sm text-muted-foreground">{students.length} peserta</p>
          </div>
        </div>

        {errorMessage && (
          <p aria-live="polite" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {errorMessage}
          </p>
        )}

        {students.length > 0 ? (
          <div className="mt-4 space-y-3">
            {students.map((student) => (
              <article className="rounded-2xl border border-border bg-card p-5 sm:p-6" key={student.id}>
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold">{student.name}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${student.is_active ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground"}`}>
                        {student.is_active ? "Aktif" : "Nonaktif"}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-muted-foreground">
                      Orang tua: {student.parent_user_id ? parentNames.get(student.parent_user_id) ?? "Akun tertaut" : "Belum ditautkan"}
                    </p>
                  </div>

                  {canWrite && editingId !== student.id && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium transition hover:bg-muted"
                        onClick={() => setEditingId(student.id)}
                        type="button"
                      >
                        Ubah
                      </button>
                      <button
                        className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium transition hover:bg-muted disabled:opacity-60"
                        disabled={isUpdatingId === student.id}
                        onClick={() => setActive(student)}
                        type="button"
                      >
                        {isUpdatingId === student.id ? "Menyimpan…" : student.is_active ? "Nonaktifkan" : "Aktifkan"}
                      </button>
                    </div>
                  )}
                </div>

                {editingId === student.id && canWrite && (
                  <div className="mt-5 border-t border-border pt-5">
                    <StudentForm
                      canWrite={canWrite}
                      communityId={communityId}
                      key={student.id}
                      onCancel={() => setEditingId(null)}
                      onSaved={() => {
                        setEditingId(null);
                        router.refresh();
                      }}
                      parents={parents}
                      student={student}
                    />
                  </div>
                )}
              </article>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <p className="font-medium">Belum ada peserta</p>
            <p className="mt-1 text-sm text-muted-foreground">Tambahkan peserta pertama melalui formulir di atas.</p>
          </div>
        )}
      </section>
    </div>
  );
}
