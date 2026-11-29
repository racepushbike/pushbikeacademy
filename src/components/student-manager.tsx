"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ChangeEvent, type FormEvent } from "react";
import { inviteParentToStudent } from "@/app/actions/community-members";
import { compressImage } from "@/lib/images/compress-image";
import { createClient } from "@/lib/supabase/client";

export type StudentRecord = {
  id: string;
  name: string;
  birth_date: string | null;
  gender: string | null;
  photo_path: string | null;
  photo_url?: string | null;
  emergency_contact_name: string | null;
  emergency_contact_phone: string | null;
  medical_notes: string | null;
  plate_number: string | null;
  bike_size: string | null;
  current_level_id: string | null;
  parent_user_id: string | null;
  is_active: boolean;
};

export type ParentOption = {
  id: string;
  name: string;
};

export type LevelOption = {
  id: string;
  name: string;
};

type StudentManagerProps = {
  communityId: string;
  students: StudentRecord[];
  parents: ParentOption[];
  levels: LevelOption[];
  maxStudents: number | null;
  canWrite: boolean;
};

type StudentFormProps = {
  communityId: string;
  parents: ParentOption[];
  levels: LevelOption[];
  canWrite: boolean;
  student?: StudentRecord;
  onCancel?: () => void;
  onSaved: () => void;
};

const GENDER_OPTIONS = [
  { value: "", label: "Belum diisi" },
  { value: "male", label: "Laki-laki" },
  { value: "female", label: "Perempuan" },
  { value: "other", label: "Lainnya" },
  { value: "undisclosed", label: "Tidak disebutkan" },
] as const;

function formatGenderLabel(gender: string | null): string | null {
  switch (gender) {
    case "male":
      return "Laki-laki";
    case "female":
      return "Perempuan";
    case "other":
      return "Lainnya";
    case "undisclosed":
      return "Tidak disebutkan";
    default:
      return null;
  }
}

function formatAgeAndBirthDate(birthDate: string | null): string | null {
  if (!birthDate) return null;
  const parsed = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return birthDate;

  const now = new Date();
  let years = now.getFullYear() - parsed.getFullYear();
  const monthDiff = now.getMonth() - parsed.getMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < parsed.getDate())) {
    years -= 1;
  }
  const formatted = parsed.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  return years >= 0 ? `${formatted} (${years} thn)` : formatted;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "R";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

async function syncStudentPhoto({
  supabase,
  communityId,
  studentId,
  newPhotoFile,
  previousPhotoPath,
  removeExistingPhoto,
}: {
  supabase: ReturnType<typeof createClient>;
  communityId: string;
  studentId: string;
  newPhotoFile: File | null;
  previousPhotoPath: string | null;
  removeExistingPhoto: boolean;
}): Promise<{ ok: true } | { ok: false; message: string }> {
  if (!newPhotoFile && !removeExistingPhoto) {
    return { ok: true };
  }

  let nextPhotoPath: string | null = previousPhotoPath;
  if (newPhotoFile) {
    let compressed: File;
    try {
      compressed = await compressImage(newPhotoFile, {
        maxBytes: 512 * 1024,
        maxDimension: 800,
      });
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : "Foto belum dapat diproses.",
      };
    }

    const uploadedPath = `${communityId}/${studentId}/avatar-${Date.now()}.webp`;
    const { error: uploadError } = await supabase.storage
      .from("student-photos")
      .upload(uploadedPath, compressed, {
        contentType: "image/webp",
        upsert: false,
      });

    if (uploadError) {
      return {
        ok: false,
        message: "Foto Rider belum berhasil diunggah. Periksa izin penyimpanan lalu coba lagi.",
      };
    }
    nextPhotoPath = uploadedPath;
  } else if (removeExistingPhoto) {
    nextPhotoPath = null;
  }

  const { error: updateError } = await supabase
    .from("students")
    .update({ photo_path: nextPhotoPath })
    .eq("community_id", communityId)
    .eq("id", studentId);

  if (updateError) {
    return {
      ok: false,
      message: "Data Rider tersimpan, tetapi path foto gagal diperbarui.",
    };
  }

  if (previousPhotoPath && previousPhotoPath !== nextPhotoPath) {
    await supabase.storage.from("student-photos").remove([previousPhotoPath]);
  }

  return { ok: true };
}

function StudentForm({
  communityId,
  parents,
  levels,
  canWrite,
  student,
  onCancel,
  onSaved,
}: StudentFormProps) {
  const [name, setName] = useState(student?.name ?? "");
  const [birthDate, setBirthDate] = useState(student?.birth_date ?? "");
  const [gender, setGender] = useState(student?.gender ?? "");
  const [currentLevelId, setCurrentLevelId] = useState(student?.current_level_id ?? "");
  const [plateNumber, setPlateNumber] = useState(student?.plate_number ?? "");
  const [bikeSize, setBikeSize] = useState(student?.bike_size ?? "");
  const [emergencyName, setEmergencyName] = useState(student?.emergency_contact_name ?? "");
  const [emergencyPhone, setEmergencyPhone] = useState(student?.emergency_contact_phone ?? "");
  const [medicalNotes, setMedicalNotes] = useState(student?.medical_notes ?? "");
  const [parentUserId, setParentUserId] = useState(student?.parent_user_id ?? "");
  const [inviteParent, setInviteParent] = useState(false);
  const [parentName, setParentName] = useState("");
  const [parentEmail, setParentEmail] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(student?.photo_url ?? null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [createdStudentId, setCreatedStudentId] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const isEditing = Boolean(student);
  const todayIso = new Date().toISOString().split("T")[0];

  useEffect(() => {
    return () => {
      if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    if (!file) return;
    if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(file);
    setPhotoPreviewUrl(URL.createObjectURL(file));
    setRemoveExistingPhoto(false);
  }

  function handleClearPhoto() {
    if (photoPreviewUrl && photoPreviewUrl.startsWith("blob:")) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    if (student?.photo_path) {
      setRemoveExistingPhoto(true);
    }
  }

  function resetCreateFields() {
    setName("");
    setBirthDate("");
    setGender("");
    setCurrentLevelId("");
    setPlateNumber("");
    setBikeSize("");
    setEmergencyName("");
    setEmergencyPhone("");
    setMedicalNotes("");
    setParentUserId("");
    setInviteParent(false);
    setParentName("");
    setParentEmail("");
    setPhotoFile(null);
    setPhotoPreviewUrl(null);
    setRemoveExistingPhoto(false);
    setCreatedStudentId(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    const supabase = createClient();
    const values = {
      name: name.trim(),
      birth_date: birthDate || null,
      gender: gender || null,
      current_level_id: currentLevelId || null,
      plate_number: plateNumber.trim() || null,
      bike_size: bikeSize.trim() || null,
      emergency_contact_name: emergencyName.trim() || null,
      emergency_contact_phone: emergencyPhone.trim() || null,
      medical_notes: medicalNotes.trim() || null,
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
        setErrorMessage(
          result.error.code === "23514" && result.error.message.includes("batas Rider")
            ? "Paket komunitas sudah mencapai batas Rider. Ajukan perubahan paket sebelum menambah Rider."
            : "Data Rider belum berhasil disimpan. Periksa kembali isian Anda.",
        );
        return;
      }

      const savedId = result.data.id;
      const photoSync = await syncStudentPhoto({
        supabase,
        communityId,
        studentId: savedId,
        newPhotoFile: photoFile,
        previousPhotoPath: student?.photo_path ?? null,
        removeExistingPhoto,
      });

      if (!photoSync.ok) {
        setCreatedStudentId(savedId);
        setErrorMessage(photoSync.message);
        return;
      }

      if (inviteParent) {
        const inviteData = new FormData();
        inviteData.set("communityId", communityId);
        inviteData.set("studentId", savedId);
        inviteData.set("fullName", parentName.trim());
        inviteData.set("email", parentEmail.trim());
        const inviteResult = await inviteParentToStudent(inviteData);
        if (!inviteResult.ok) {
          setCreatedStudentId(savedId);
          setErrorMessage(`Data Rider tersimpan, tetapi undangan wali belum berhasil: ${inviteResult.message}`);
          return;
        }
        setSuccessMessage(
          inviteResult.status === "invited"
            ? "Undangan wali terkirim. Wali akan menerima email untuk membuat kata sandi."
            : inviteResult.status === "resent"
              ? "Tautan baru terkirim. Minta wali memakai email terbaru untuk membuat kata sandi."
              : "Akun wali yang sudah terdaftar berhasil ditautkan.",
        );
      } else {
        setSuccessMessage("Data Rider berhasil disimpan.");
      }

      if (!isEditing) {
        resetCreateFields();
      }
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

      {/* Foto Rider */}
      <div className="mt-4 flex flex-wrap items-center gap-4 rounded-xl border border-border bg-background/60 p-4">
        {photoPreviewUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            alt="Pratinjau foto Rider"
            className="size-16 rounded-full border border-border object-cover"
            src={photoPreviewUrl}
          />
        ) : (
          <div className="flex size-16 items-center justify-center rounded-full border border-dashed border-border bg-muted text-sm font-semibold text-muted-foreground">
            {name.trim() ? getInitials(name) : "Foto"}
          </div>
        )}
        <div className="min-w-0 flex-1 space-y-1.5">
          <p className="text-sm font-medium">
            Foto Rider <span className="font-normal text-muted-foreground">(opsional)</span>
          </p>
          <p className="text-xs text-muted-foreground">
            PNG, JPG, atau WebP. Disimpan privat untuk pelatih & admin komunitas.
          </p>
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <label className="inline-flex h-8 cursor-pointer items-center rounded-lg border border-border bg-card px-3 text-xs font-medium transition hover:bg-muted">
              <span>{photoPreviewUrl ? "Ganti foto" : "Pilih foto"}</span>
              <input
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                disabled={!canWrite || isSubmitting}
                onChange={handlePhotoChange}
                type="file"
              />
            </label>
            {photoPreviewUrl && (
              <button
                className="inline-flex h-8 items-center rounded-lg border border-border px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground"
                disabled={!canWrite || isSubmitting}
                onClick={handleClearPhoto}
                type="button"
              >
                Hapus foto
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Data Utama */}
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
            max={todayIso}
            onChange={(event) => setBirthDate(event.target.value)}
            type="date"
            value={birthDate}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Jenis kelamin <span className="font-normal text-muted-foreground">(opsional)</span>
          <select
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            onChange={(event) => setGender(event.target.value)}
            value={gender}
          >
            {GENDER_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Level saat ini <span className="font-normal text-muted-foreground">(opsional)</span>
          <select
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting || levels.length === 0}
            onChange={(event) => setCurrentLevelId(event.target.value)}
            value={currentLevelId}
          >
            <option value="">{levels.length === 0 ? "Belum ada level di kurikulum" : "Belum ditentukan"}</option>
            {levels.map((level) => (
              <option key={level.id} value={level.id}>{level.name}</option>
            ))}
          </select>
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Nomor plat (number plate) <span className="font-normal text-muted-foreground">(opsional)</span>
          <input
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            maxLength={24}
            onChange={(event) => setPlateNumber(event.target.value)}
            placeholder="Contoh: 07 atau 128"
            value={plateNumber}
          />
        </label>

        <label className="block space-y-2 text-sm font-medium">
          Ukuran sepeda / catatan gear <span className="font-normal text-muted-foreground">(opsional)</span>
          <input
            autoComplete="off"
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            maxLength={60}
            onChange={(event) => setBikeSize(event.target.value)}
            placeholder="Contoh: 12 inch"
            value={bikeSize}
          />
        </label>
      </div>

      {/* Keselamatan & Kesehatan */}
      <fieldset className="mt-4 space-y-3 rounded-xl border border-border p-4">
        <legend className="px-1 text-sm font-medium">
          Keselamatan & kesehatan <span className="font-normal text-muted-foreground">(opsional)</span>
        </legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block space-y-2 text-sm font-medium">
            Nama kontak darurat
            <input
              autoComplete="off"
              className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
              disabled={!canWrite || isSubmitting}
              maxLength={120}
              onChange={(event) => setEmergencyName(event.target.value)}
              placeholder="Contoh: Ibu Rina"
              value={emergencyName}
            />
          </label>
          <label className="block space-y-2 text-sm font-medium">
            No. HP / WhatsApp darurat
            <input
              autoComplete="tel"
              className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
              disabled={!canWrite || isSubmitting}
              maxLength={32}
              onChange={(event) => setEmergencyPhone(event.target.value)}
              placeholder="Contoh: 081234567890"
              type="tel"
              value={emergencyPhone}
            />
          </label>
          <label className="block space-y-2 text-sm font-medium sm:col-span-2">
            Catatan medis / alergi
            <textarea
              className="min-h-20 w-full rounded-xl border border-input bg-background px-4 py-2.5 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
              disabled={!canWrite || isSubmitting}
              maxLength={500}
              onChange={(event) => setMedicalNotes(event.target.value)}
              placeholder="Contoh: Riwayat asma ringan atau alergi tertentu (kosongkan jika tidak ada)"
              value={medicalNotes}
            />
          </label>
        </div>
      </fieldset>

      {/* Akun Wali */}
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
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

export function StudentManager({
  communityId,
  students,
  parents,
  levels,
  maxStudents,
  canWrite,
}: StudentManagerProps) {
  const router = useRouter();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isUpdatingId, setIsUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");

  const parentNames = new Map(parents.map((parent) => [parent.id, parent.name]));
  const levelNames = new Map(levels.map((level) => [level.id, level.name]));
  const activeCount = students.filter((student) => student.is_active).length;
  const isAtLimit = maxStudents !== null && activeCount >= maxStudents;

  const filteredStudents = students.filter((student) => {
    if (statusFilter === "active" && !student.is_active) return false;
    if (statusFilter === "inactive" && student.is_active) return false;
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const matchName = student.name.toLowerCase().includes(q);
    const matchPlate = (student.plate_number ?? "").toLowerCase().includes(q);
    return matchName || matchPlate;
  });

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
      {/* Info kuota Rider */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card px-5 py-4">
        <div className="text-sm">
          <span className="font-semibold">Kuota Rider aktif: </span>
          <span>
            {maxStudents !== null ? `${activeCount} / ${maxStudents} Rider` : `${activeCount} Rider (tanpa batas)`}
          </span>
          {isAtLimit && (
            <span className="ml-2 text-amber-700 dark:text-amber-300">
              — Batas paket tercapai.
            </span>
          )}
        </div>
        {isAtLimit && (
          <Link
            className="text-xs font-semibold text-primary underline-offset-4 hover:underline"
            href={`/communities/${communityId}/subscription`}
          >
            Upgrade paket →
          </Link>
        )}
      </div>

      {canWrite && (
        <StudentForm
          canWrite={canWrite}
          communityId={communityId}
          levels={levels}
          onSaved={() => router.refresh()}
          parents={parents}
        />
      )}

      <section aria-labelledby="student-list-heading">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-lg font-semibold" id="student-list-heading">Daftar Rider</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Menampilkan {filteredStudents.length} dari {students.length} Rider
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              aria-label="Cari Rider"
              className="h-10 w-full rounded-xl border border-input bg-background px-3.5 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring sm:w-56"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari nama atau no. plat…"
              type="search"
              value={searchQuery}
            />
            <select
              aria-label="Filter status Rider"
              className="h-10 rounded-xl border border-input bg-background px-3 text-sm outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
              onChange={(event) => setStatusFilter(event.target.value as "all" | "active" | "inactive")}
              value={statusFilter}
            >
              <option value="all">Semua status</option>
              <option value="active">Aktif</option>
              <option value="inactive">Nonaktif</option>
            </select>
          </div>
        </div>

        {errorMessage && (
          <p aria-live="polite" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
            {errorMessage}
          </p>
        )}

        {filteredStudents.length > 0 ? (
          <div className="mt-4 space-y-3">
            {filteredStudents.map((student) => {
              const genderLabel = formatGenderLabel(student.gender);
              const ageLabel = formatAgeAndBirthDate(student.birth_date);
              const levelLabel = student.current_level_id ? levelNames.get(student.current_level_id) : null;

              return (
                <article className="rounded-2xl border border-border bg-card p-5 sm:p-6" key={student.id}>
                  <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                    <div className="flex items-start gap-4">
                      {student.photo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          alt={`Foto ${student.name}`}
                          className="size-12 shrink-0 rounded-full border border-border object-cover"
                          src={student.photo_url}
                        />
                      ) : (
                        <div className="flex size-12 shrink-0 items-center justify-center rounded-full border border-border bg-muted text-sm font-semibold text-muted-foreground">
                          {getInitials(student.name)}
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-semibold">{student.name}</h3>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              student.is_active
                                ? "bg-primary/10 text-primary"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {student.is_active ? "Aktif" : "Nonaktif"}
                          </span>
                          {student.plate_number && (
                            <span className="rounded-full border border-border bg-background px-2.5 py-0.5 text-xs font-medium text-foreground">
                              Plat #{student.plate_number}
                            </span>
                          )}
                          {levelLabel && (
                            <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                              {levelLabel}
                            </span>
                          )}
                        </div>

                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span>
                            Orang tua:{" "}
                            {student.parent_user_id
                              ? parentNames.get(student.parent_user_id) ?? "Akun tertaut"
                              : "Belum ditautkan"}
                          </span>
                          {ageLabel && <span>Lahir: {ageLabel}</span>}
                          {genderLabel && <span>{genderLabel}</span>}
                          {student.bike_size && <span>Sepeda: {student.bike_size}</span>}
                        </div>

                        {(student.emergency_contact_name || student.emergency_contact_phone || student.medical_notes) && (
                          <div className="mt-2 space-y-1 text-xs text-muted-foreground">
                            {(student.emergency_contact_name || student.emergency_contact_phone) && (
                              <p>
                                Kontak darurat: {student.emergency_contact_name ?? "-"}
                                {student.emergency_contact_phone ? ` (${student.emergency_contact_phone})` : ""}
                              </p>
                            )}
                            {student.medical_notes && (
                              <p className="text-amber-700 dark:text-amber-300">
                                Catatan medis: {student.medical_notes}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {canWrite && editingId !== student.id && (
                      <div className="flex flex-wrap gap-2">
                        <Link
                          className="inline-flex h-9 items-center justify-center rounded-lg border border-border px-3 text-sm font-medium transition hover:bg-muted"
                          href={`/communities/${communityId}/progress`}
                        >
                          Progres
                        </Link>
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
                        levels={levels}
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
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <p className="font-medium">
              {students.length === 0 ? "Belum ada Rider" : "Tidak ada Rider yang cocok"}
            </p>
            <p className="mt-1 text-sm text-muted-foreground">
              {students.length === 0
                ? "Tambahkan Rider pertama melalui formulir di atas."
                : "Coba ubah kata kunci pencarian atau filter status."}
            </p>
          </div>
        )}
      </section>
    </div>
  );
}
