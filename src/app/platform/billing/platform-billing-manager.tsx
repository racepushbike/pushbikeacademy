"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";
import { formatIdr } from "@/lib/pricing";

export type PlatformPaymentRecord = {
  id: string;
  communityId: string;
  communityName: string;
  planCode: string;
  amountIdr: number;
  periodMonths: number;
  paidAt: string;
  notes: string;
};

export function PlatformBillingManager({
  communities,
  plans,
  payments,
  today,
  userId,
}: {
  communities: Array<{ id: string; name: string }>;
  plans: Array<{ code: string; name: string; monthlyPriceIdr: number | null }>;
  payments: PlatformPaymentRecord[];
  today: string;
  userId: string;
}) {
  const router = useRouter();
  const [communityId, setCommunityId] = useState(communities[0]?.id ?? "");
  const [planCode, setPlanCode] = useState(plans[0]?.code ?? "komunitas");
  const [amountIdr, setAmountIdr] = useState(String(plans[0]?.monthlyPriceIdr ?? 99000));
  const [periodMonths, setPeriodMonths] = useState("1");
  const [paidAt, setPaidAt] = useState(today);
  const [notes, setNotes] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const totalRevenue = payments.reduce((sum, p) => sum + p.amountIdr, 0);
  const currentMonth = today.slice(0, 7);
  const monthRevenue = payments
    .filter((p) => p.paidAt.startsWith(currentMonth))
    .reduce((sum, p) => sum + p.amountIdr, 0);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");

    const amt = Number(amountIdr);
    const months = Number(periodMonths);
    if (!communityId || !Number.isSafeInteger(amt) || amt < 0 || !Number.isSafeInteger(months) || months < 1) {
      setError("Periksa komunitas, nominal, dan durasi bulan.");
      return;
    }

    setIsSaving(true);
    try {
      const { error: insertError } = await createClient()
        .from("platform_subscription_payments")
        .insert({
          community_id: communityId,
          plan_code: planCode,
          amount_idr: amt,
          period_months: months,
          paid_at: paidAt,
          notes: notes.trim(),
          recorded_by: userId,
        });

      if (insertError) {
        setError("Pembayaran belum berhasil dicatat.");
        return;
      }

      setNotes("");
      setSuccess("Pembayaran langganan berhasil dicatat.");
      router.refresh();
    } catch {
      setError("Koneksi belum siap. Coba lagi.");
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Pendapatan Bulan Ini</p>
          <p className="mt-1 text-xl font-bold text-emerald-700 dark:text-emerald-300">{formatIdr(monthRevenue)}</p>
        </div>
        <div className="rounded-2xl border border-border bg-card p-4">
          <p className="text-xs text-muted-foreground">Total Pendapatan Tercatat</p>
          <p className="mt-1 text-xl font-bold">{formatIdr(totalRevenue)}</p>
        </div>
      </div>

      <form className="rounded-2xl border border-border bg-card p-4 sm:p-6" onSubmit={handleSubmit}>
        <h2 className="font-semibold">Catat pembayaran langganan klub</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1.5 text-sm font-medium">
            Komunitas
            <select className="h-11 rounded-xl border border-input bg-background px-3" onChange={(e) => setCommunityId(e.target.value)} required value={communityId}>
              {communities.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Paket
            <select
              className="h-11 rounded-xl border border-input bg-background px-3"
              onChange={(e) => {
                const code = e.target.value;
                setPlanCode(code);
                const found = plans.find((p) => p.code === code);
                if (found?.monthlyPriceIdr !== null && found?.monthlyPriceIdr !== undefined) {
                  setAmountIdr(String(found.monthlyPriceIdr * Math.max(1, Number(periodMonths) || 1)));
                }
              }}
              value={planCode}
            >
              {plans.map((p) => (
                <option key={p.code} value={p.code}>{p.name}</option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Nominal (Rp)
            <input className="h-11 rounded-xl border border-input bg-background px-3" min={0} onChange={(e) => setAmountIdr(e.target.value)} required step={1} type="number" value={amountIdr} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Durasi (bulan)
            <input className="h-11 rounded-xl border border-input bg-background px-3" max={36} min={1} onChange={(e) => setPeriodMonths(e.target.value)} required type="number" value={periodMonths} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Tanggal bayar
            <input className="h-11 rounded-xl border border-input bg-background px-3" onChange={(e) => setPaidAt(e.target.value)} required type="date" value={paidAt} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Catatan <span className="font-normal text-muted-foreground">(opsional)</span>
            <input className="h-11 rounded-xl border border-input bg-background px-3" maxLength={200} onChange={(e) => setNotes(e.target.value)} placeholder="Misal: Transfer BCA" value={notes} />
          </label>
        </div>

        {error && <p className="mt-4 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
        {success && <p className="mt-4 rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">{success}</p>}

        <button className="mt-4 min-h-11 w-full rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:w-auto" disabled={isSaving} type="submit">
          {isSaving ? "Menyimpan…" : "Simpan pembayaran"}
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Riwayat Pembayaran ({payments.length})</h2>
        {payments.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border bg-card p-6 text-center text-sm text-muted-foreground">
            Belum ada pembayaran tercatat.
          </p>
        ) : (
          payments.map((p) => (
            <article className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4" key={p.id}>
              <div>
                <h3 className="font-semibold">{p.communityName} · {p.planCode}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {new Date(`${p.paidAt}T00:00:00Z`).toLocaleDateString("id-ID", { dateStyle: "medium", timeZone: "UTC" })} · {p.periodMonths} bulan
                  {p.notes && ` · ${p.notes}`}
                </p>
              </div>
              <p className="text-base font-bold text-emerald-700 dark:text-emerald-300">{formatIdr(p.amountIdr)}</p>
            </article>
          ))
        )}
      </section>
    </div>
  );
}
