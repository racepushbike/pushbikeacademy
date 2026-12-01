"use client";

import { useActionState } from "react";
import {
  archivePlatformCommunity,
  restoreArchivedCommunity,
  togglePublicRegistrationApproval,
  transferCommunityOwner,
  updatePlatformCommunity,
  type CommunityControlState,
} from "./actions";

const initialState: CommunityControlState = { ok: false, message: "" };

export type PlatformCommunity = {
  id: string;
  name: string;
  slug: string;
  status: "trial" | "active" | "expired" | "suspended";
  plan: string;
  trial_ends_at: string;
  created_at: string;
  archived_at: string | null;
  approved_at: string | null;
  public_registration_enabled: boolean;
  count: number;
  activeRiders: number;
  coachCount: number;
  maxRiders: number | null;
  maxCoaches: number | null;
  adminNames: string[];
  adminOptions?: Array<{ userId: string; name: string }>;
  adminPhones: string[];
  contactPhone: string | null;
  trainingLocation: string | null;
};

function buildWhatsAppLink(rawPhone: string | null, communityName: string) {
  if (!rawPhone) return null;
  const trimmed = rawPhone.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;
  const phone = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62") || trimmed.startsWith("+")
      ? digits
      : digits.startsWith("8")
        ? `62${digits}`
        : digits;
  const text = `Halo admin ${communityName}, saya dari tim Pushbike Academy Indonesia.`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

export function CommunityControl({
  community,
  plans,
}: {
  community: PlatformCommunity;
  plans: Array<{ code: string; name: string }>;
}) {
  const [state, formAction, pending] = useActionState(updatePlatformCommunity, initialState);
  const [restoreState, restoreAction, isRestoring] = useActionState(restoreArchivedCommunity, initialState);
  const [archiveState, archiveAction, isArchiving] = useActionState(archivePlatformCommunity, initialState);
  const [approvalState, approvalAction, isUpdatingApproval] = useActionState(togglePublicRegistrationApproval, initialState);
  const [transferState, transferAction, isTransferring] = useActionState(transferCommunityOwner, initialState);

  const trialEndDate = new Date(community.trial_ends_at).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  const statusLabel = {
    trial: "Trial",
    active: "Aktif",
    expired: "Baca saja",
    suspended: "Ditangguhkan",
  }[community.status];

  const primaryPhone = community.contactPhone || community.adminPhones[0] || null;
  const whatsAppUrl = buildWhatsAppLink(primaryPhone, community.name);

  return (
    <article className="rounded-2xl border border-border bg-card p-4 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h2 className="break-words text-lg font-semibold tracking-tight sm:text-xl">{community.name}</h2>
          <p className="mt-0.5 break-all text-xs text-muted-foreground sm:text-sm">/komunitas/{community.slug}</p>

          <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
            <span className={`rounded-full px-2.5 py-1 font-medium ${community.archived_at ? "bg-amber-100 text-amber-950 dark:bg-amber-950/50 dark:text-amber-200" : community.status === "active" ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200" : "bg-muted"}`}>
              {community.archived_at ? "Diarsipkan" : statusLabel}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 font-medium">Paket: {community.plan}</span>
            <span className="rounded-full bg-muted px-2.5 py-1 font-medium">
              Rider: {community.activeRiders}{community.maxRiders !== null ? ` / ${community.maxRiders}` : ""}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 font-medium">
              Coach: {community.coachCount}{community.maxCoaches !== null ? ` / ${community.maxCoaches}` : ""}
            </span>
            <span className="rounded-full bg-muted px-2.5 py-1 font-medium">{community.count} anggota</span>
            <span className="rounded-full bg-muted px-2.5 py-1 font-medium">
              Berakhir: {new Date(community.trial_ends_at).toLocaleDateString("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" })}
            </span>
            <span className={`rounded-full px-2.5 py-1 font-medium ${community.approved_at ? "bg-emerald-100 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200" : "bg-amber-100 text-amber-950 dark:bg-amber-950/50 dark:text-amber-200"}`}>
              {community.approved_at ? "Pendaftaran publik: Disetujui" : "Pendaftaran publik: Belum disetujui"}
            </span>
          </div>

          <div className="mt-3 space-y-1 text-sm text-muted-foreground">
            <p>
              Admin: {community.adminNames.length > 0 ? community.adminNames.join(", ") : "Belum ada admin komunitas"}
            </p>
            {community.trainingLocation && (
              <p className="text-xs">Lokasi: {community.trainingLocation}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 sm:flex-col sm:items-end">
          <p className="text-xs text-muted-foreground">
            Dibuat {new Date(community.created_at).toLocaleDateString("id-ID", { dateStyle: "medium", timeZone: "Asia/Jakarta" })}
          </p>
          {whatsAppUrl && (
            <a
              className="inline-flex min-h-9 items-center rounded-lg border border-emerald-600/30 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 dark:border-emerald-500/30 dark:bg-emerald-950/40 dark:text-emerald-200 dark:hover:bg-emerald-950/60"
              href={whatsAppUrl}
              rel="noopener noreferrer"
              target="_blank"
            >
              Chat WhatsApp Admin
            </a>
          )}
        </div>
      </div>

      {community.archived_at ? (
        <form action={restoreAction} className="mt-5 border-t border-border pt-5">
          <input name="communityId" type="hidden" value={community.id} />
          <button
            className="min-h-11 w-full rounded-xl bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-60 sm:w-auto"
            disabled={isRestoring}
            type="submit"
          >
            {isRestoring ? "Memulihkan…" : "Pulihkan komunitas"}
          </button>
          {restoreState.message && (
            <p aria-live="polite" className={`mt-3 rounded-xl px-4 py-3 text-sm ${restoreState.ok ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100" : "bg-destructive/10 text-destructive"}`}>
              {restoreState.message}
            </p>
          )}
        </form>
      ) : (
        <>
          <form
            action={formAction}
            className="mt-5 grid gap-3 border-t border-border pt-5 sm:grid-cols-2 lg:grid-cols-4"
            onSubmit={(event) => {
              const formData = new FormData(event.currentTarget);
              const nextStatus = String(formData.get("status") ?? "");
              if ((nextStatus === "suspended" || nextStatus === "expired") && nextStatus !== community.status) {
                const label = nextStatus === "suspended" ? "Ditangguhkan (akses diblokir)" : "Baca saja";
                if (!window.confirm(`Ubah status ${community.name} menjadi "${label}"?`)) {
                  event.preventDefault();
                }
              }
            }}
          >
            <input name="communityId" type="hidden" value={community.id} />
            <input name="operation" type="hidden" value="save" />
            <label className="space-y-1.5 text-sm font-medium">
              <span>Status</span>
              <select className="h-11 w-full rounded-xl border border-input bg-background px-3" defaultValue={community.status} name="status">
                <option value="trial">Trial</option>
                <option value="active">Aktif</option>
                <option value="expired">Baca saja</option>
                <option value="suspended">Ditangguhkan</option>
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              <span>Paket</span>
              <select className="h-11 w-full rounded-xl border border-input bg-background px-3" defaultValue={community.plan} name="plan" required>
                {!plans.some((plan) => plan.code === community.plan) && <option value={community.plan}>{community.plan}</option>}
                {plans.map((plan) => <option key={plan.code} value={plan.code}>{plan.name}</option>)}
              </select>
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              <span>Akhir trial</span>
              <input className="h-11 w-full rounded-xl border border-input bg-background px-3" defaultValue={trialEndDate} name="trialEndDate" required type="date" />
            </label>
            <div className="flex flex-col justify-end gap-2.5">
              <label className="flex min-h-10 items-center gap-2 text-xs text-muted-foreground">
                <input className="size-4 accent-primary" name="paymentConfirmed" type="checkbox" />
                Pembayaran dikonfirmasi
              </label>
              <button className="inline-flex h-11 w-full items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60" disabled={pending} type="submit">
                {pending ? "Menyimpan…" : "Simpan pengaturan"}
              </button>
            </div>
          </form>

          <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <form action={formAction} className="w-full sm:w-auto">
              <input name="communityId" type="hidden" value={community.id} />
              <input name="operation" type="hidden" value="extend_trial" />
              <button
                className="min-h-11 w-full rounded-xl border border-border px-4 text-sm font-medium transition hover:bg-muted disabled:opacity-60 sm:w-auto"
                disabled={pending || community.status === "suspended" || community.status === "active"}
                type="submit"
              >
                Perpanjang trial 30 hari
              </button>
            </form>
            <form
              action={approvalAction}
              className="w-full sm:w-auto"
              onSubmit={(event) => {
                if (community.approved_at && !window.confirm(`Cabut persetujuan pendaftaran publik ${community.name}? Pendaftaran mandiri akan dinonaktifkan.`)) {
                  event.preventDefault();
                }
              }}
            >
              <input name="communityId" type="hidden" value={community.id} />
              <input name="approve" type="hidden" value={community.approved_at ? "false" : "true"} />
              <button
                className={`min-h-11 w-full rounded-xl border px-4 text-sm font-medium transition disabled:opacity-60 sm:w-auto ${
                  community.approved_at
                    ? "border-border hover:bg-muted"
                    : "border-primary/40 bg-primary/10 text-primary hover:bg-primary/15"
                }`}
                disabled={isUpdatingApproval}
                type="submit"
              >
                {isUpdatingApproval
                  ? "Memproses…"
                  : community.approved_at
                    ? "Cabut persetujuan pendaftaran publik"
                    : "Setujui pendaftaran publik"}
              </button>
            </form>
            <form
              action={archiveAction}
              className="w-full sm:w-auto"
              onSubmit={(event) => {
                if (!window.confirm(`Arsipkan ${community.name}? Semua anggota kehilangan akses, tetapi data tetap tersimpan.`)) event.preventDefault();
              }}
            >
              <input name="communityId" type="hidden" value={community.id} />
              <button
                className="min-h-11 w-full rounded-xl border border-destructive/40 px-4 text-sm font-medium text-destructive transition hover:bg-destructive/10 disabled:opacity-60 sm:w-auto"
                disabled={isArchiving}
                type="submit"
              >
                {isArchiving ? "Mengarsipkan…" : "Arsipkan komunitas"}
              </button>
            </form>
          </div>

          {approvalState.message && (
            <p aria-live="polite" className={`mt-3 rounded-xl px-4 py-3 text-sm ${approvalState.ok ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100" : "bg-destructive/10 text-destructive"}`}>
              {approvalState.message}
            </p>
          )}
          {archiveState.message && (
            <p aria-live="polite" className={`mt-3 rounded-xl px-4 py-3 text-sm ${archiveState.ok ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100" : "bg-destructive/10 text-destructive"}`}>
              {archiveState.message}
            </p>
          )}
          {community.adminOptions && community.adminOptions.length > 1 && (
            <form
              action={transferAction}
              className="mt-4 flex flex-col gap-2 border-t border-border pt-4 sm:flex-row sm:items-end"
              onSubmit={(event) => {
                if (!window.confirm(`Pindahkan hak Owner ${community.name} ke admin yang dipilih?`)) {
                  event.preventDefault();
                }
              }}
            >
              <input name="communityId" type="hidden" value={community.id} />
              <label className="grid flex-1 gap-1 text-xs font-medium text-muted-foreground">
                Transfer Owner ke admin lain
                <select className="h-10 rounded-xl border border-input bg-background px-3 text-sm text-foreground" name="newOwnerUserId" required>
                  {community.adminOptions.map((opt) => (
                    <option key={opt.userId} value={opt.userId}>{opt.name}</option>
                  ))}
                </select>
              </label>
              <button
                className="min-h-10 rounded-xl border border-border px-4 text-xs font-semibold transition hover:bg-muted disabled:opacity-60"
                disabled={isTransferring}
                type="submit"
              >
                {isTransferring ? "Memproses…" : "Transfer Owner"}
              </button>
            </form>
          )}
          {transferState.message && (
            <p aria-live="polite" className={`mt-3 rounded-xl px-4 py-3 text-sm ${transferState.ok ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100" : "bg-destructive/10 text-destructive"}`}>
              {transferState.message}
            </p>
          )}
        </>
      )}

      {state.message && (
        <p aria-live="polite" className={`mt-4 rounded-xl px-4 py-3 text-sm ${state.ok ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100" : "bg-destructive/10 text-destructive"}`}>
          {state.message}
        </p>
      )}
      {!community.archived_at && (
        <p className="mt-3 text-xs leading-5 text-muted-foreground">
          Harga dibahas langsung. Pembayaran dan aktivasi masih dikonfirmasi manual.
        </p>
      )}
    </article>
  );
}
