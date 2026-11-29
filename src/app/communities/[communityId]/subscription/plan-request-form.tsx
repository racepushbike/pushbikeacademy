"use client";

import { useActionState, useState } from "react";
import { requestPlanChange, type PlanRequestState } from "./actions";

const initialState: PlanRequestState = { ok: false, message: "" };

export function PlanRequestForm({
  communityId,
  currentPlan,
  plans,
  hasPending,
}: {
  communityId: string;
  currentPlan: string;
  plans: Array<{ code: string; name: string; description: string; max_riders: number | null; max_coaches: number | null }>;
  hasPending: boolean;
}) {
  const [selectedPlan, setSelectedPlan] = useState(plans.find((plan) => plan.code !== currentPlan)?.code ?? "");
  const [state, action, pending] = useActionState(requestPlanChange, initialState);

  return (
    <form action={action} className="mt-6 space-y-4">
      <input name="communityId" type="hidden" value={communityId} />
      {plans.map((plan) => (
        <label className={`block cursor-pointer rounded-2xl border p-4 transition ${selectedPlan === plan.code ? "border-primary bg-primary/5" : "border-border bg-card"}`} key={plan.code}>
          <span className="flex items-start gap-3">
            <input checked={selectedPlan === plan.code} className="mt-1 size-4 accent-primary" disabled={pending || hasPending || plan.code === currentPlan} name="planCode" onChange={() => setSelectedPlan(plan.code)} type="radio" value={plan.code} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-2 font-semibold">{plan.name}{plan.code === currentPlan && <span className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">Paket saat ini</span>}</span>
              <span className="mt-1 block text-sm leading-6 text-muted-foreground">{plan.description}</span>
              <span className="mt-2 block text-xs text-muted-foreground">Batas: {plan.max_riders === null ? "tanpa batas Rider" : `${plan.max_riders} Rider`} · {plan.max_coaches === null ? "tanpa batas pelatih" : `${plan.max_coaches} pelatih`}</span>
            </span>
          </span>
        </label>
      ))}
      <p className="text-sm leading-6 text-muted-foreground">Harga dan pembayaran dikonfirmasi manual oleh Super Admin. Belum ada pembayaran otomatis.</p>
      <button className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-60" disabled={!selectedPlan || pending || hasPending} type="submit">{pending ? "Mengirim…" : hasPending ? "Permintaan menunggu" : "Minta perubahan paket"}</button>
      {state.message && <p aria-live="polite" className={`rounded-xl px-4 py-3 text-sm ${state.ok ? "bg-emerald-50 text-emerald-900" : "bg-destructive/10 text-destructive"}`}>{state.message}</p>}
    </form>
  );
}
