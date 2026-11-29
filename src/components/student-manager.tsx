"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { inviteParentToStudent } from "@/app/actions/community-members";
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
  const [inviteParent, setInviteParent] = useState(false);
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [createdStudentId, setCreatedStudentId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const isEditing = Boolean(student);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    const supabase = createClient();
    const values = {
      name: name.trim(),
      birth_date: birthDate || null,
      parent_user_id: inviteParent ? (student?.parent_user_id ?? null) : (parentUserId || null),
    };

    try {
      const studentId = student?.id ?? createdStudentId;
      const result = studentId
        ? await supabase
          .from("students")
          .update(values)
          .eq("community_id", communityId)
          .eq("id", studentId)
          .select("id")
          .single()
        : await supabase
          .from("students")
          .insert({ ...values, community_id: communityId })
          .select("id")
          .single();

      if (result.error) {
        setErrorMessage(result.error.code === "23514" && result.error.message.includes("batas Rider")
          ? "Paket komunitas sudah mencapai batas Rider. Ajukan perubahan paket sebelum menambah Rider."
          : "Data Rider belum berhasil disimpan. Periksa nama dan akun orang tua.");
        return;
      }

      if (inviteParent) {
        const inviteData = new FormData();
        inviteData.set("communityId", communityId);
        inviteData.set("studentId", result.data.id);
        inviteData.set("fullName", parentName.trim());
        inviteData.set("email", parentEmail.trim());
        const inviteResult = await inviteParentToStudent(inviteData);
        if (!inviteResult.ok) {
          setCreatedStudentId(result.data.id);
          setErrorMessage(`Data Rider tersimpan, tetapi undangan wali belum berhasil: ${inviteResult.message}`);
          return;
        }
        setSuccessMessage(inviteResult.status === "invited"
          ? "Undangan wali terkirim. Wali akan menerima email untuk membuat kata sandi."
          : inviteResult.status === "resent"
            ? "Tautan baru terkirim. Minta wali memakai email terbaru untuk membuat kata sandi."
            : "Akun wali yang sudah terdaftar berhasil ditautkan.");
      } else {
        setSuccessMessage("Data Rider berhasil disimpan.");
      }

      setName("");
      setBirthDate("");
      setParentUserId("");
      setInviteParent(false);
      setParentName("");
      setParentEmail("");
      setCreatedStudentId(null);
      onSaved();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa pengaturan Supabase, lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="rounded-2xl border border-border bg-card p-5 sm:p-6" onSubmit={handleSubmit}>
      <h2 className="font-semibold">{isEditing ? "Ubah data Rider" : "Tambah Rider"}</h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2 text-sm font-medium">
          Nama Rider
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
          Akun wali yang sudah terdaftar <span className="font-normal text-muted-foreground">(opsional)</span>
          <select
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting || inviteParent}
            onChange={(event) => setParentUserId(event.target.value)}
            value={parentUserId}
          >
            <option value="">Belum ditautkan</option>
            {parents.map((parent) => (
              <option key={parent.id} value={parent.id}>{parent.name}</option>
            ))}
          </select>
          <span className="block text-xs font-normal text-muted-foreground">
            Pilih akun wali yang sudah menjadi anggota komunitas, atau undang wali baru di bawah.
          </span>
        </label>

        <fieldset className="space-y-3 rounded-xl border border-border p-4 sm:col-span-2">
          <legend className="px-1 text-sm font-medium">Akun wali baru</legend>
          <label className="flex items-start gap-3 text-sm">
            <input
              checked={inviteParent}
              className="mt-1 size-4 accent-primary"
              disabled={!canWrite || isSubmitting}
              onChange={(event) => {
                setInviteParent(event.target.checked);
                if (event.target.checked) setParentUserId("");
              }}
              type="checkbox"
            />
            <span>Undang wali untuk membuat akun dan melihat progres Rider ini</span>
          </label>
          {inviteParent && (
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-2 text-sm font-medium">
                Nama wali
                <input
                  autoComplete="name"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4"
                  disabled={!canWrite || isSubmitting}
                  maxLength={120}
                  minLength={2}
                  onChange={(event) => setParentName(event.target.value)}
                  required
                  value={parentName}
                />
              </label>
              <label className="block space-y-2 text-sm font-medium">
                Email wali
                <input
                  autoComplete="email"
                  className="h-11 w-full rounded-xl border border-input bg-background px-4"
                  disabled={!canWrite || isSubmitting}
                  onChange={(event) => setParentEmail(event.target.value)}
                  required
                  type="email"
                  value={parentEmail}
                />
              </label>
            </div>
          )}
        </fieldset>
      </div>

      {errorMessage && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p aria-live="polite" className="mt-4 rounded-xl bg-primary/10 px-4 py-3 text-sm text-foreground">
          {successMessage}
        </p>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
          disabled={!canWrite || isSubmitting}
          type="submit"
        >
          {isSubmitting ? "Menyimpan…" : inviteParent ? "Simpan Rider & undang wali" : isEditing ? "Simpan perubahan" : "Tambah Rider"}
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
    if (student.is_active && !window.confirm("Nonaktifkan Rider? Data dan riwayatnya tetap tersimpan.")) return;

    setErrorMessage("");
    setIsUpdatingId(student.id);
    try {
      const { error } = await createClient()
        .from("students")
        .update({ is_active: nextActiveState })
        .eq("community_id", communityId)
        .eq("id", student.id);

      if (error) {
        setErrorMessage("Status Rider belum berhasil diubah. Coba lagi.");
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
            <h2 className="text-lg font-semibold" id="student-list-heading">Daftar Rider</h2>
            <p className="mt-1 text-sm text-muted-foreground">{students.length} Rider</p>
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
            <p className="font-medium">Belum ada Rider</p>
            <p className="mt-1 text-sm text-muted-foreground">Tambahkan Rider pertama melalui formulir di atas.</p>
          </div>
        )}
      </section>
    </div>
  );
}
