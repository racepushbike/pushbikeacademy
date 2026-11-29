"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type RaceResultItem = {
  id: string;
  student_id: string;
  student_name: string;
  event_name: string;
  event_date: string;
  category: string | null;
  position: string | null;
  notes: string | null;
  source: "manual" | "racepushbike";
};

export type RaceStudentOption = {
  id: string;
  name: string;
};

export function RaceResultsManager({
  communityId,
  userId,
  students,
  results,
}: {
  communityId: string;
  userId: string;
  students: RaceStudentOption[];
  results: RaceResultItem[];
}) {
  const router = useRouter();
  const [studentId, setStudentId] = useState(students[0]?.id ?? "");
  const [eventName, setEventName] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [category, setCategory] = useState("");
  const [position, setPosition] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMessage(null);
    setError(null);

    const supabase = createClient();
    const { error: err } = await supabase.from("race_results").insert({
      community_id: communityId,
      student_id: studentId,
      event_name: eventName.trim(),
      event_date: eventDate,
      category: category.trim() || null,
      position: position.trim() || null,
      notes: notes.trim() || null,
      source: "manual",
      created_by: userId,
    });

    if (err) {
      setError(err.message);
      setSaving(false);
      return;
    }

    setEventName("");
    setEventDate("");
    setCategory("");
    setPosition("");
    setNotes("");
    setMessage("Riwayat lomba berhasil disimpan.");
    setSaving(false);
    router.refresh();
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: err } = await supabase.from("race_results").delete().eq("id", id);
    if (err) setError(err.message);
    else {
      setMessage("Riwayat lomba dihapus.");
      router.refresh();
    }
    setBusyId(null);
  }

  return (
    <div className="space-y-6">
      {message && (
        <p className="rounded-xl border border-[#c6dec8] bg-[#edf5eb] px-4 py-3 text-sm text-[#355f39]">
          {message}
        </p>
      )}
      {error && (
        <p className="rounded-xl border border-[#f0c7cf] bg-[#faedf0] px-4 py-3 text-sm text-[#9e384b]">
          {error}
        </p>
      )}

      <section className="rounded-2xl border border-[#e5e2db] bg-white p-5 sm:p-6">
        <h2 className="mb-4 text-lg font-semibold text-[#17211e]">
          Catat Hasil Lomba Rider
        </h2>
        {students.length === 0 ? (
          <p className="text-sm text-[#748078]">Belum ada Rider aktif.</p>
        ) : (
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-[#4a5550]">
                Rider *
              </label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                className="w-full rounded-xl border border-[#dcd8cf] bg-white px-3 py-2 text-sm outline-none focus:border-[#17211e]"
              >
                {students.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4a5550]">
                Tanggal Lomba *
              </label>
              <input
                type="date"
                required
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full rounded-xl border border-[#dcd8cf] px-3 py-2 text-sm outline-none focus:border-[#17211e]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4a5550]">
                Nama Event / Lomba *
              </label>
              <input
                type="text"
                required
                value={eventName}
                onChange={(e) => setEventName(e.target.value)}
                placeholder="Contoh: Pushbike Cup Bandung"
                className="w-full rounded-xl border border-[#dcd8cf] px-3 py-2 text-sm outline-none focus:border-[#17211e]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4a5550]">
                Kategori / Kelas Usia
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Contoh: Boys 4 Tahun"
                className="w-full rounded-xl border border-[#dcd8cf] px-3 py-2 text-sm outline-none focus:border-[#17211e]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4a5550]">
                Hasil / Podium
              </label>
              <input
                type="text"
                value={position}
                onChange={(e) => setPosition(e.target.value)}
                placeholder="Contoh: Juara 2 / Finalis"
                className="w-full rounded-xl border border-[#dcd8cf] px-3 py-2 text-sm outline-none focus:border-[#17211e]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-[#4a5550]">
                Catatan
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Opsional"
                className="w-full rounded-xl border border-[#dcd8cf] px-3 py-2 text-sm outline-none focus:border-[#17211e]"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-xl bg-[#17211e] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#2b3a35] disabled:opacity-50"
              >
                {saving ? "Menyimpan..." : "Simpan Hasil Lomba"}
              </button>
            </div>
          </form>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-[#17211e]">Daftar Riwayat Lomba</h2>
        {results.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-[#dcd8cf] bg-white p-6 text-sm text-[#748078]">
            Belum ada riwayat lomba yang dicatat.
          </p>
        ) : (
          <div className="space-y-2.5">
            {results.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-[#e5e2db] bg-white p-4"
              >
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#17211e]">{r.student_name}</span>
                    {r.position && (
                      <span className="rounded-full bg-[#fff4e5] px-2.5 py-0.5 text-xs font-medium text-[#9a5b13]">
                        {r.position}
                      </span>
                    )}
                    <span className="rounded-full bg-[#f1f2f0] px-2 py-0.5 text-[11px] text-[#6a736e]">
                      {r.source === "racepushbike" ? "racepushbike.com" : "Manual"}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#4a5550]">
                    {r.event_name} • {r.event_date}
                    {r.category ? ` • ${r.category}` : ""}
                  </p>
                  {r.notes && <p className="mt-1 text-xs text-[#748078]">{r.notes}</p>}
                </div>

                <button
                  type="button"
                  disabled={busyId === r.id}
                  onClick={() => handleDelete(r.id)}
                  className="rounded-xl border border-[#dcd8cf] px-3 py-1.5 text-xs font-medium text-[#9e384b] hover:bg-[#faedf0] disabled:opacity-50"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
