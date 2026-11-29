"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export type AdminRegistrationItem = {
  id: string;
  child_name: string;
  parent_name: string;
  parent_phone: string;
  class_name: string;
  registration_type: "regular" | "trial";
  status: string;
  payment_proof_path: string | null;
  rejected_reason: string | null;
  created_at: string;
};

const STATUS_BADGE: Record<string, { label: string; style: string }> = {
  pending_payment: { label: "Menunggu Bayar", style: "bg-[#fff4e5] text-[#9a5b13]" },
  pending_verification: { label: "Perlu Verifikasi", style: "bg-[#edf4fa] text-[#356389]" },
  active: { label: "Aktif", style: "bg-[#edf5eb] text-[#3c6e41]" },
  waitlisted: { label: "Waitlist", style: "bg-[#f2eef8] text-[#6d4c8a]" },
  rejected: { label: "Ditolak", style: "bg-[#faedf0] text-[#9e384b]" },
  cancelled: { label: "Dibatalkan", style: "bg-[#f1f2f0] text-[#6a736e]" },
};

export function RegistrationAdminManager({
  communityId,
  publicRegistrationEnabled,
  registrations,
}: {
  communityId: string;
  publicRegistrationEnabled: boolean;
  registrations: AdminRegistrationItem[];
}) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [toggling, setToggling] = useState(false);
  const [filterType, setFilterType] = useState<"all" | "trial" | "regular">("all");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const filtered = registrations.filter((r) =>
    filterType === "all" ? true : r.registration_type === filterType
  );

  async function togglePublicRegistration() {
    setToggling(true);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: err } = await supabase
      .from("communities")
      .update({ public_registration_enabled: !publicRegistrationEnabled })
      .eq("id", communityId);

    if (err) {
      setError(err.message);
    } else {
      setMessage(
        !publicRegistrationEnabled
          ? "Pendaftaran mandiri komunitas diaktifkan."
          : "Pendaftaran mandiri komunitas dinonaktifkan."
      );
      router.refresh();
    }
    setToggling(false);
  }

  async function handleApprove(id: string) {
    setBusyId(id);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: err } = await supabase.rpc("approve_registration", {
      p_registration_id: id,
    });
    if (err) setError(err.message);
    else {
      setMessage("Pendaftaran disetujui.");
      router.refresh();
    }
    setBusyId(null);
  }

  async function handlePromote(id: string) {
    setBusyId(id);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: err } = await supabase.rpc("promote_from_waitlist", {
      p_registration_id: id,
    });
    if (err) setError(err.message);
    else {
      setMessage("Pendaftar dipromosikan dari waitlist.");
      router.refresh();
    }
    setBusyId(null);
  }

  async function handleReject(id: string) {
    const reason = window.prompt("Masukkan alasan penolakan:");
    if (!reason || !reason.trim()) return;

    setBusyId(id);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error: err } = await supabase.rpc("reject_registration", {
      p_registration_id: id,
      p_reason: reason.trim(),
    });
    if (err) setError(err.message);
    else {
      setMessage("Pendaftaran ditolak.");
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

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e5e2db] bg-white p-4">
        <div>
          <p className="text-sm font-semibold text-[#17211e]">
            Status Pendaftaran Mandiri Komunitas
          </p>
          <p className="text-xs text-[#748078]">
            {publicRegistrationEnabled
              ? "Aktif — orang tua dapat mendaftar ke kelas yang dibuka."
              : "Nonaktif — orang tua belum dapat mengirim pendaftaran mandiri."}
          </p>
        </div>
        <button
          type="button"
          disabled={toggling}
          onClick={togglePublicRegistration}
          className={`rounded-xl px-4 py-2 text-xs font-medium ${
            publicRegistrationEnabled
              ? "border border-[#dcd8cf] bg-white text-[#17211e] hover:bg-[#f4f2ec]"
              : "bg-[#17211e] text-white hover:bg-[#2b3a35]"
          }`}
        >
          {toggling
            ? "Menyimpan..."
            : publicRegistrationEnabled
            ? "Tutup Pendaftaran"
            : "Buka Pendaftaran"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            ["all", "Semua"],
            ["trial", "Free Trial"],
            ["regular", "Reguler"],
          ] as const
        ).map(([key, label]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilterType(key)}
            className={`rounded-xl px-3 py-1.5 text-xs font-medium ${
              filterType === key
                ? "bg-[#17211e] text-white"
                : "border border-[#dcd8cf] bg-white text-[#4a5550]"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-[#dcd8cf] bg-white p-6 text-sm text-[#748078]">
          Belum ada pendaftaran masuk.
        </p>
      ) : (
        <div className="space-y-3">
          {filtered.map((reg) => {
            const badge = STATUS_BADGE[reg.status] ?? {
              label: reg.status,
              style: "bg-[#f1f2f0] text-[#6a736e]",
            };
            const canApprove =
              reg.status === "pending_verification" || reg.status === "pending_payment";
            const canReject = [
              "pending_payment",
              "pending_verification",
              "waitlisted",
            ].includes(reg.status);

            return (
              <div
                key={reg.id}
                className="rounded-2xl border border-[#e5e2db] bg-white p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[#17211e]">{reg.child_name}</span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          reg.registration_type === "trial"
                            ? "bg-[#fff0e7] text-[#c75832]"
                            : "bg-[#edf4fa] text-[#356389]"
                        }`}
                      >
                        {reg.registration_type === "trial" ? "Free Trial" : "Reguler"}
                      </span>
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${badge.style}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4a5550]">
                      Kelas: <span className="font-medium">{reg.class_name}</span> • Wali:{" "}
                      {reg.parent_name} ({reg.parent_phone || "-"})
                    </p>
                    {reg.payment_proof_path && (
                      <p className="mt-1 text-xs text-[#356389]">
                        Bukti bayar terunggah: {reg.payment_proof_path}
                      </p>
                    )}
                    {reg.rejected_reason && (
                      <p className="mt-1 text-xs text-[#9e384b]">
                        Alasan ditolak: {reg.rejected_reason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {canApprove && (
                      <button
                        type="button"
                        disabled={busyId === reg.id}
                        onClick={() => handleApprove(reg.id)}
                        className="rounded-xl bg-[#17211e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2b3a35] disabled:opacity-50"
                      >
                        Setujui
                      </button>
                    )}
                    {reg.status === "waitlisted" && (
                      <button
                        type="button"
                        disabled={busyId === reg.id}
                        onClick={() => handlePromote(reg.id)}
                        className="rounded-xl bg-[#17211e] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#2b3a35] disabled:opacity-50"
                      >
                        Promosikan
                      </button>
                    )}
                    {canReject && (
                      <button
                        type="button"
                        disabled={busyId === reg.id}
                        onClick={() => handleReject(reg.id)}
                        className="rounded-xl border border-[#f0c7cf] bg-[#faedf0] px-3 py-1.5 text-xs font-medium text-[#9e384b] hover:bg-[#f6dce2] disabled:opacity-50"
                      >
                        Tolak
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
