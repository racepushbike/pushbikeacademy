"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export type AssessmentIndicatorType = "score" | "checklist" | "rubric" | "measured";
export type AssessmentDirection = "higher_better" | "lower_better";

export type AssessmentStudent = {
  id: string;
  name: string;
};

export type AssessmentClass = {
  id: string;
  name: string;
  students: AssessmentStudent[];
};

export type AssessmentIndicator = {
  id: string;
  name: string;
  type: AssessmentIndicatorType;
  unit: string | null;
  direction: AssessmentDirection;
  target: number | null;
  config: unknown;
  skillName: string;
  levelName: string;
};

type AssessmentManagerProps = {
  communityId: string;
  classes: AssessmentClass[];
  indicators: AssessmentIndicator[];
  userId: string;
  isAdmin: boolean;
  canWrite: boolean;
};

type AssessmentResult = {
  id: string;
  value_num: number | null;
  value_text: string | null;
  condition_note: string | null;
  recorded_by: string | null;
  assessed_at: string;
};

type AssessmentEntryProps = {
  communityId: string;
  student: AssessmentStudent;
  indicator: AssessmentIndicator;
  userId: string;
  isAdmin: boolean;
  canWrite: boolean;
};

const inputClassName = "h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";
const labelClassName = "block space-y-2 text-sm font-medium";
const buttonClassName = "inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 py-2 text-sm font-medium text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButtonClassName = "inline-flex min-h-10 items-center justify-center rounded-xl border border-border px-3 py-2 text-sm font-medium transition hover:bg-muted disabled:cursor-not-allowed disabled:opacity-60";
const dangerButtonClassName = "inline-flex min-h-10 items-center justify-center rounded-xl px-3 py-2 text-sm font-medium text-destructive transition hover:bg-destructive/10 disabled:cursor-not-allowed disabled:opacity-60";

function readConfig(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function configNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function rubricLabels(indicator: AssessmentIndicator): string[] {
  const labels = readConfig(indicator.config).levels;
  return Array.isArray(labels)
    ? labels.filter((label): label is string => typeof label === "string" && Boolean(label.trim())).map((label) => label.trim())
    : [];
}

function formatAssessedAt(value: string) {
  return new Date(value).toLocaleString("id-ID", {
    timeZone: "Asia/Jakarta",
    dateStyle: "medium",
    timeStyle: "short",
  });
}

function displayResult(result: AssessmentResult, indicator: AssessmentIndicator) {
  if (indicator.type === "checklist") return result.value_num === 1 ? "Bisa" : "Belum bisa";
  if (indicator.type === "rubric" && result.value_text) return result.value_text;
  if (result.value_num === null) return result.value_text ?? "—";
  return indicator.unit ? `${result.value_num} ${indicator.unit}` : String(result.value_num);
}

export function AssessmentManager({
  communityId,
  classes,
  indicators,
  userId,
  isAdmin,
  canWrite,
}: AssessmentManagerProps) {
  const [classId, setClassId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [indicatorId, setIndicatorId] = useState("");
  const selectedClass = classes.find((classRecord) => classRecord.id === classId);
  const selectedStudent = selectedClass?.students.find((student) => student.id === studentId);
  const selectedIndicator = indicators.find((indicator) => indicator.id === indicatorId);
  const orderedIndicators = useMemo(
    () => [...indicators].sort((left, right) => left.levelName.localeCompare(right.levelName, "id")
      || left.skillName.localeCompare(right.skillName, "id")
      || left.name.localeCompare(right.name, "id")),
    [indicators],
  );

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-3">
          <label className={labelClassName}>
            Kelas
            <select className={inputClassName} onChange={(event) => {
              setClassId(event.target.value);
              setStudentId("");
            }} value={classId}>
              <option value="">Pilih kelas</option>
              {classes.map((classRecord) => (
                <option key={classRecord.id} value={classRecord.id}>{classRecord.name}</option>
              ))}
            </select>
          </label>
          <label className={labelClassName}>
            Rider
            <select className={inputClassName} disabled={!selectedClass} onChange={(event) => setStudentId(event.target.value)} value={studentId}>
              <option value="">Pilih Rider</option>
              {selectedClass?.students.map((student) => (
                <option key={student.id} value={student.id}>{student.name}</option>
              ))}
            </select>
          </label>
          <label className={labelClassName}>
            Indikator
            <select className={inputClassName} disabled={!selectedStudent} onChange={(event) => setIndicatorId(event.target.value)} value={indicatorId}>
              <option value="">Pilih indikator</option>
              {orderedIndicators.map((indicator) => (
                <option key={indicator.id} value={indicator.id}>
                  {indicator.levelName} · {indicator.skillName} · {indicator.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        {classes.length === 0 && <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">Belum ada kelas aktif yang bisa dinilai.</p>}
        {selectedClass && selectedClass.students.length === 0 && <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">Belum ada Rider aktif yang terdaftar di kelas ini.</p>}
        {indicators.length === 0 && <p className="mt-4 rounded-xl bg-muted px-4 py-3 text-sm leading-6 text-muted-foreground">Belum ada indikator kurikulum. Admin perlu menambahkannya di halaman Kurikulum.</p>}
      </section>

      {selectedStudent && selectedIndicator && (
        <AssessmentEntry
          canWrite={canWrite}
          communityId={communityId}
          indicator={selectedIndicator}
          isAdmin={isAdmin}
          key={`${selectedStudent.id}:${selectedIndicator.id}`}
          student={selectedStudent}
          userId={userId}
        />
      )}
    </div>
  );
}

function AssessmentEntry({ communityId, student, indicator, userId, isAdmin, canWrite }: AssessmentEntryProps) {
  const config = readConfig(indicator.config);
  const minValue = configNumber(config.min);
  const maxValue = configNumber(config.max);
  const rubrics = rubricLabels(indicator);
  const configReady = indicator.type === "score"
    ? minValue !== null && maxValue !== null && maxValue > minValue
    : indicator.type === "rubric"
      ? rubrics.length >= 2
      : indicator.type === "measured"
        ? Boolean(indicator.unit?.trim())
        : true;

  const [value, setValue] = useState("");
  const [conditionNote, setConditionNote] = useState("");
  const [editingResult, setEditingResult] = useState<AssessmentResult | null>(null);
  const [history, setHistory] = useState<AssessmentResult[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [busyResultId, setBusyResultId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  const refreshHistory = useCallback(async () => {
    const { data, error } = await createClient()
      .from("assessment_results")
      .select("id, value_num, value_text, condition_note, recorded_by, assessed_at")
      .eq("community_id", communityId)
      .eq("student_id", student.id)
      .eq("indicator_id", indicator.id)
      .order("assessed_at", { ascending: false })
      .limit(10);

    if (error) {
      setErrorMessage("Riwayat penilaian belum dapat dimuat. Coba muat ulang halaman.");
      setHistory([]);
    } else {
      setHistory((data ?? []) as AssessmentResult[]);
    }
    setIsLoadingHistory(false);
  }, [communityId, indicator.id, student.id]);

  useEffect(() => {
    let isCurrent = true;
    async function loadHistory() {
      const { data, error } = await createClient()
        .from("assessment_results")
        .select("id, value_num, value_text, condition_note, recorded_by, assessed_at")
        .eq("community_id", communityId)
        .eq("student_id", student.id)
        .eq("indicator_id", indicator.id)
        .order("assessed_at", { ascending: false })
        .limit(10);
      if (!isCurrent) return;
      if (error) {
        setErrorMessage("Riwayat penilaian belum dapat dimuat. Coba muat ulang halaman.");
        setHistory([]);
      } else {
        setHistory((data ?? []) as AssessmentResult[]);
      }
      setIsLoadingHistory(false);
    }
    void loadHistory();
    return () => {
      isCurrent = false;
    };
  }, [communityId, indicator.id, student.id]);

  function makeValues() {
    if (indicator.type === "checklist") {
      if (value !== "0" && value !== "1") return { error: "Pilih apakah Rider sudah bisa melakukan skill ini." };
      return { values: { value_num: Number(value), value_text: null, condition_note: null } };
    }

    if (!value.trim() || !Number.isFinite(Number(value))) {
      return { error: "Isi nilai penilaian dengan angka yang valid." };
    }
    const numericValue = Number(value);

    if (indicator.type === "score" && (minValue === null || maxValue === null || numericValue < minValue || numericValue > maxValue)) {
      return { error: `Nilai harus berada di antara ${minValue ?? "batas minimum"} dan ${maxValue ?? "batas maksimum"}.` };
    }
    if (indicator.type === "rubric" && (!Number.isInteger(numericValue) || numericValue < 1 || numericValue > rubrics.length)) {
      return { error: "Pilih tahap rubrik yang tersedia." };
    }
    if (indicator.type === "measured" && !indicator.unit?.trim()) {
      return { error: "Satuan indikator belum diatur. Perbaiki indikator di halaman Kurikulum." };
    }

    return {
      values: {
        value_num: numericValue,
        value_text: indicator.type === "rubric" ? rubrics[numericValue - 1] : null,
        condition_note: indicator.type === "measured" ? conditionNote.trim() || null : null,
      },
    };
  }

  function beginCorrection(result: AssessmentResult) {
    setEditingResult(result);
    setValue(result.value_num === null ? "" : String(result.value_num));
    setConditionNote(result.condition_note ?? "");
    setErrorMessage("");
    setSuccessMessage("");
  }

  function cancelCorrection() {
    setEditingResult(null);
    setValue("");
    setConditionNote("");
    setErrorMessage("");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    if (!configReady) {
      setErrorMessage("Pengaturan indikator belum lengkap. Perbaiki indikator di halaman Kurikulum.");
      return;
    }

    const parsed = makeValues();
    if (!parsed.values) {
      setErrorMessage(parsed.error ?? "Nilai belum valid.");
      return;
    }

    setIsSaving(true);
    try {
      const supabase = createClient();
      const result = editingResult
        ? await supabase
          .from("assessment_results")
          .update(parsed.values)
          .eq("community_id", communityId)
          .eq("id", editingResult.id)
        : await supabase.from("assessment_results").insert({
          ...parsed.values,
          community_id: communityId,
          student_id: student.id,
          indicator_id: indicator.id,
          recorded_by: userId,
        });

      if (result.error) {
        setErrorMessage("Penilaian belum berhasil disimpan. Periksa akses dan koneksi Supabase.");
        return;
      }

      setSuccessMessage(editingResult ? "Koreksi penilaian tersimpan." : "Penilaian tersimpan.");
      setEditingResult(null);
      setValue("");
      setConditionNote("");
      await refreshHistory();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa jaringan, lalu coba lagi.");
    } finally {
      setIsSaving(false);
    }
  }

  async function removeResult(result: AssessmentResult) {
    if (!window.confirm("Hapus hasil penilaian ini? Riwayat ini tidak dapat dipulihkan.")) return;
    setErrorMessage("");
    setSuccessMessage("");
    setBusyResultId(result.id);
    try {
      const { error } = await createClient()
        .from("assessment_results")
        .delete()
        .eq("community_id", communityId)
        .eq("id", result.id);
      if (error) {
        setErrorMessage("Hasil penilaian belum berhasil dihapus. Periksa akses, lalu coba lagi.");
        return;
      }
      if (editingResult?.id === result.id) cancelCorrection();
      setSuccessMessage("Hasil penilaian dihapus.");
      await refreshHistory();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa jaringan, lalu coba lagi.");
    } finally {
      setBusyResultId(null);
    }
  }

  const targetLabel = indicator.target === null
    ? null
    : indicator.type === "rubric" && Number.isInteger(indicator.target)
      ? `Tahap target: ${rubrics[indicator.target - 1] ?? indicator.target}`
      : `Target: ${indicator.target}${indicator.unit ? ` ${indicator.unit}` : ""}`;

  return (
    <section className="space-y-5">
      <div className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <p className="text-sm font-semibold text-primary">{indicator.levelName} · {indicator.skillName}</p>
        <h2 className="mt-1 text-xl font-semibold">{indicator.name}</h2>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <span>{indicatorTypeLabel(indicator.type)}</span>
          {indicator.unit && <span>Satuan: {indicator.unit}</span>}
          {indicator.type !== "checklist" && <span>Arah: {indicator.direction === "higher_better" ? "makin besar" : "makin kecil"} lebih baik</span>}
          {targetLabel && <span>{targetLabel}</span>}
        </div>
        {indicator.type === "measured" && typeof config.condition === "string" && config.condition && (
          <p className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">Kondisi tes: {config.condition}</p>
        )}
      </div>

      <form className="rounded-2xl border border-border bg-card p-5 sm:p-6" onSubmit={handleSubmit}>
        <h3 className="font-semibold">{editingResult ? "Koreksi penilaian" : "Catat penilaian"}</h3>
        {editingResult && <p className="mt-1 text-sm text-muted-foreground">Waktu asli penilaian tetap dipakai saat koreksi.</p>}

        {indicator.type === "score" && (
          <label className={`${labelClassName} mt-4 max-w-md`}>
            Nilai {minValue !== null && maxValue !== null ? `(rentang ${minValue}–${maxValue})` : ""}
            <input className={inputClassName} disabled={!canWrite || !configReady || isSaving} max={maxValue ?? undefined} min={minValue ?? undefined} onChange={(event) => setValue(event.target.value)} required step="any" type="number" value={value} />
          </label>
        )}

        {indicator.type === "checklist" && (
          <fieldset className="mt-4">
            <legend className="text-sm font-medium">Apakah Rider sudah bisa?</legend>
            <div className="mt-2 grid gap-2 sm:grid-cols-2">
              {[{ value: "1", label: "Bisa" }, { value: "0", label: "Belum bisa" }].map((option) => (
                <label className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border border-border px-4 py-3 text-sm transition hover:bg-muted ${value === option.value ? "border-primary bg-primary/5" : ""}`} key={option.value}>
                  <input checked={value === option.value} disabled={!canWrite || isSaving} name="checklist-value" onChange={(event) => setValue(event.target.value)} type="radio" value={option.value} />
                  <span>{option.label}</span>
                </label>
              ))}
            </div>
          </fieldset>
        )}

        {indicator.type === "rubric" && (
          <label className={`${labelClassName} mt-4 max-w-xl`}>
            Tahap kemampuan
            <select className={inputClassName} disabled={!canWrite || !configReady || isSaving} onChange={(event) => setValue(event.target.value)} required value={value}>
              <option value="">Pilih tahap</option>
              {rubrics.map((label, index) => <option key={`${index}:${label}`} value={index + 1}>{index + 1}. {label}</option>)}
            </select>
          </label>
        )}

        {indicator.type === "measured" && (
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <label className={labelClassName}>
              Nilai ({indicator.unit})
              <input className={inputClassName} disabled={!canWrite || !configReady || isSaving} onChange={(event) => setValue(event.target.value)} required step="any" type="number" value={value} />
            </label>
            <label className={labelClassName}>
              Kondisi tes <span className="font-normal text-muted-foreground">(opsional)</span>
              <input className={inputClassName} disabled={!canWrite || isSaving} maxLength={200} onChange={(event) => setConditionNote(event.target.value)} placeholder={typeof config.condition === "string" ? config.condition : ""} value={conditionNote} />
            </label>
          </div>
        )}

        {!configReady && <p className="mt-4 rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-950 dark:bg-amber-950/30 dark:text-amber-100">Pengaturan indikator belum lengkap. Admin perlu memperbaikinya di halaman Kurikulum.</p>}
        {canWrite && <p className="mt-4 text-xs text-muted-foreground">Waktu penilaian dicatat otomatis saat disimpan.</p>}
        {!canWrite && <p className="mt-4 text-sm text-muted-foreground">Komunitas dalam mode baca saja. Penilaian baru tidak dapat disimpan.</p>}

        {errorMessage && <p aria-live="polite" className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{errorMessage}</p>}
        {successMessage && <p aria-live="polite" className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">{successMessage}</p>}
        <div className="mt-5 flex flex-wrap gap-2">
          <button className={buttonClassName} disabled={!canWrite || !configReady || isSaving} type="submit">{isSaving ? "Menyimpan…" : editingResult ? "Simpan koreksi" : "Simpan penilaian"}</button>
          {editingResult && <button className={secondaryButtonClassName} disabled={isSaving} onClick={cancelCorrection} type="button">Batal koreksi</button>}
        </div>
      </form>

      <section aria-labelledby="assessment-history-heading" className="rounded-2xl border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h3 className="font-semibold" id="assessment-history-heading">Riwayat penilaian</h3>
            <p className="mt-1 text-sm text-muted-foreground">10 hasil terbaru untuk Rider dan indikator ini.</p>
          </div>
          <span className="text-sm text-muted-foreground">{history.length} hasil</span>
        </div>

        {isLoadingHistory ? (
          <p className="mt-4 text-sm text-muted-foreground">Memuat riwayat…</p>
        ) : history.length > 0 ? (
          <div className="mt-4 space-y-3">
            {history.map((result) => {
              const canCorrect = canWrite && (isAdmin || result.recorded_by === userId);
              return (
                <article className="rounded-xl border border-border p-4" key={result.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{displayResult(result, indicator)}</p>
                      <p className="mt-1 text-sm text-muted-foreground">{formatAssessedAt(result.assessed_at)}</p>
                      {result.condition_note && <p className="mt-2 text-sm text-muted-foreground">Kondisi: {result.condition_note}</p>}
                    </div>
                    {canCorrect && <div className="flex flex-wrap gap-2">
                      <button className={secondaryButtonClassName} disabled={isSaving || busyResultId === result.id} onClick={() => beginCorrection(result)} type="button">Koreksi</button>
                      <button className={dangerButtonClassName} disabled={isSaving || busyResultId === result.id} onClick={() => removeResult(result)} type="button">Hapus</button>
                    </div>}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted-foreground">Belum ada hasil penilaian untuk pilihan ini.</p>
        )}
      </section>
    </section>
  );
}

function indicatorTypeLabel(type: AssessmentIndicatorType) {
  switch (type) {
    case "score": return "Skor angka";
    case "checklist": return "Ceklis";
    case "rubric": return "Rubrik bertahap";
    case "measured": return "Angka terukur";
  }
}
