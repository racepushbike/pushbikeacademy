"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export type InventoryItemRecord = {
  id: string;
  name: string;
  category: string;
  totalQty: number;
  notes: string;
};

export type InventoryLoanRecord = {
  id: string;
  itemId: string;
  itemName: string;
  studentId: string | null;
  borrowerLabel: string;
  qty: number;
  borrowedAt: string;
  returnedAt: string | null;
  notes: string;
};

const CATEGORIES = ["Sepeda Pushbike", "Helm", "Protector", "Cone / Alat Latihan", "Lainnya"];

export function InventoryManager({
  communityId,
  items,
  loans,
  students,
  canWrite,
  today,
  userId,
}: {
  communityId: string;
  items: InventoryItemRecord[];
  loans: InventoryLoanRecord[];
  students: Array<{ id: string; name: string }>;
  canWrite: boolean;
  today: string;
  userId: string;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<"items" | "loans">("items");
  const [name, setName] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [totalQty, setTotalQty] = useState("1");
  const [notes, setNotes] = useState("");

  const [loanItemId, setLoanItemId] = useState(items[0]?.id ?? "");
  const [loanStudentId, setLoanStudentId] = useState("");
  const [borrowerName, setBorrowerName] = useState("");
  const [loanQty, setLoanQty] = useState("1");
  const [loanNotes, setLoanNotes] = useState("");

  const [isSaving, setIsSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const borrowedQtyByItem = new Map<string, number>();
  for (const loan of loans) {
    if (!loan.returnedAt) {
      borrowedQtyByItem.set(loan.itemId, (borrowedQtyByItem.get(loan.itemId) ?? 0) + loan.qty);
    }
  }

  async function handleAddItem(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const qty = Number(totalQty);
    if (!name.trim() || !Number.isSafeInteger(qty) || qty < 0) {
      setError("Isi nama alat dan jumlah stok yang valid.");
      return;
    }

    setIsSaving(true);
    try {
      const { error: insertErr } = await createClient()
        .from("community_inventory")
        .insert({
          community_id: communityId,
          name: name.trim(),
          category,
          total_qty: qty,
          notes: notes.trim(),
        });
      if (insertErr) {
        setError("Alat belum berhasil ditambahkan.");
        return;
      }
      setName("");
      setTotalQty("1");
      setNotes("");
      setSuccess("Alat berhasil ditambahkan ke inventaris.");
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAddLoan(e: FormEvent) {
    e.preventDefault();
    setError("");
    setSuccess("");
    const qty = Number(loanQty);
    if (!loanItemId || !Number.isSafeInteger(qty) || qty < 1) {
      setError("Pilih alat dan jumlah pinjam yang valid.");
      return;
    }
    if (!loanStudentId && !borrowerName.trim()) {
      setError("Pilih Rider atau isi nama peminjam.");
      return;
    }

    setIsSaving(true);
    try {
      const { error: insertErr } = await createClient()
        .from("inventory_loans")
        .insert({
          community_id: communityId,
          item_id: loanItemId,
          student_id: loanStudentId || null,
          borrower_name: borrowerName.trim(),
          qty,
          borrowed_at: today,
          notes: loanNotes.trim(),
          created_by: userId,
        });
      if (insertErr) {
        setError("Peminjaman belum berhasil dicatat.");
        return;
      }
      setLoanStudentId("");
      setBorrowerName("");
      setLoanQty("1");
      setLoanNotes("");
      setSuccess("Peminjaman alat berhasil dicatat.");
      router.refresh();
    } finally {
      setIsSaving(false);
    }
  }

  async function markReturned(loanId: string) {
    setBusyId(loanId);
    await createClient()
      .from("inventory_loans")
      .update({ returned_at: today })
      .eq("community_id", communityId)
      .eq("id", loanId);
    setBusyId(null);
    router.refresh();
  }

  async function deleteItem(item: InventoryItemRecord) {
    if (!window.confirm(`Hapus alat "${item.name}" dari inventaris?`)) return;
    setBusyId(item.id);
    await createClient().from("community_inventory").delete().eq("community_id", communityId).eq("id", item.id);
    setBusyId(null);
    router.refresh();
  }

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap gap-2">
        <button
          className={`min-h-10 rounded-xl px-4 text-sm font-medium transition ${tab === "items" ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:bg-muted"}`}
          onClick={() => setTab("items")}
          type="button"
        >
          Stok Alat ({items.length})
        </button>
        <button
          className={`min-h-10 rounded-xl px-4 text-sm font-medium transition ${tab === "loans" ? "bg-primary text-primary-foreground" : "border border-border bg-card hover:bg-muted"}`}
          onClick={() => setTab("loans")}
          type="button"
        >
          Peminjaman ({loans.filter((l) => !l.returnedAt).length} aktif)
        </button>
      </div>

      {error && <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{error}</p>}
      {success && <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">{success}</p>}

      {tab === "items" ? (
        <>
          {canWrite && (
            <form className="rounded-2xl border border-border bg-card p-4 sm:p-6" onSubmit={handleAddItem}>
              <h2 className="font-semibold">Tambah alat inventaris</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">
                  Nama alat
                  <input className="h-11 rounded-xl border border-input bg-background px-3" maxLength={120} onChange={(e) => setName(e.target.value)} placeholder="Misal: Strider 12 Merah #1" required value={name} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Kategori
                  <select className="h-11 rounded-xl border border-input bg-background px-3" onChange={(e) => setCategory(e.target.value)} value={category}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Jumlah stok
                  <input className="h-11 rounded-xl border border-input bg-background px-3" min={0} onChange={(e) => setTotalQty(e.target.value)} required type="number" value={totalQty} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Catatan kondisi <span className="font-normal text-muted-foreground">(opsional)</span>
                  <input className="h-11 rounded-xl border border-input bg-background px-3" maxLength={200} onChange={(e) => setNotes(e.target.value)} value={notes} />
                </label>
              </div>
              <button className="mt-4 min-h-11 w-full rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:w-auto" disabled={isSaving} type="submit">
                {isSaving ? "Menyimpan…" : "Tambah alat"}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {items.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                Belum ada alat di inventaris.
              </p>
            ) : (
              items.map((item) => {
                const borrowed = borrowedQtyByItem.get(item.id) ?? 0;
                const available = Math.max(0, item.totalQty - borrowed);
                return (
                  <article className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4" key={item.id}>
                    <div>
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium">{item.category}</span>
                      <h3 className="mt-1.5 font-semibold">{item.name}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Tersedia: <strong>{available}</strong> dari {item.totalQty} unit
                        {borrowed > 0 && ` · Sedang dipinjam: ${borrowed}`}
                      </p>
                      {item.notes && <p className="mt-1 text-xs text-muted-foreground">{item.notes}</p>}
                    </div>
                    {canWrite && (
                      <button
                        className="min-h-9 rounded-lg px-3 text-xs font-medium text-destructive hover:bg-destructive/10 disabled:opacity-60"
                        disabled={busyId === item.id}
                        onClick={() => deleteItem(item)}
                        type="button"
                      >
                        Hapus
                      </button>
                    )}
                  </article>
                );
              })
            )}
          </div>
        </>
      ) : (
        <>
          {canWrite && items.length > 0 && (
            <form className="rounded-2xl border border-border bg-card p-4 sm:p-6" onSubmit={handleAddLoan}>
              <h2 className="font-semibold">Catat peminjaman alat</h2>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">
                  Alat
                  <select className="h-11 rounded-xl border border-input bg-background px-3" onChange={(e) => setLoanItemId(e.target.value)} required value={loanItemId}>
                    {items.map((i) => <option key={i.id} value={i.id}>{i.name}</option>)}
                  </select>
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Rider <span className="font-normal text-muted-foreground">(jika terdaftar)</span>
                  <select className="h-11 rounded-xl border border-input bg-background px-3" onChange={(e) => setLoanStudentId(e.target.value)} value={loanStudentId}>
                    <option value="">Bukan Rider terdaftar / Trial</option>
                    {students.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </label>
                {!loanStudentId && (
                  <label className="grid gap-1.5 text-sm font-medium">
                    Nama peminjam
                    <input className="h-11 rounded-xl border border-input bg-background px-3" maxLength={120} onChange={(e) => setBorrowerName(e.target.value)} placeholder="Misal: Anak Trial - Bima" value={borrowerName} />
                  </label>
                )}
                <label className="grid gap-1.5 text-sm font-medium">
                  Jumlah
                  <input className="h-11 rounded-xl border border-input bg-background px-3" min={1} onChange={(e) => setLoanQty(e.target.value)} required type="number" value={loanQty} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
                  Catatan <span className="font-normal text-muted-foreground">(opsional)</span>
                  <input className="h-11 rounded-xl border border-input bg-background px-3" maxLength={200} onChange={(e) => setLoanNotes(e.target.value)} value={loanNotes} />
                </label>
              </div>
              <button className="mt-4 min-h-11 w-full rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground disabled:opacity-60 sm:w-auto" disabled={isSaving} type="submit">
                {isSaving ? "Menyimpan…" : "Catat pinjaman"}
              </button>
            </form>
          )}

          <div className="space-y-3">
            {loans.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                Belum ada riwayat peminjaman alat.
              </p>
            ) : (
              loans.map((loan) => (
                <article className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4" key={loan.id}>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${loan.returnedAt ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200" : "bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200"}`}>
                        {loan.returnedAt ? "Dikembalikan" : "Dipinjam"}
                      </span>
                      <span className="text-xs text-muted-foreground">{loan.borrowedAt}</span>
                    </div>
                    <h3 className="mt-1.5 font-semibold">{loan.itemName} ({loan.qty} unit)</h3>
                    <p className="text-sm text-muted-foreground">Peminjam: {loan.borrowerLabel}</p>
                    {loan.notes && <p className="mt-0.5 text-xs text-muted-foreground">{loan.notes}</p>}
                  </div>
                  {canWrite && !loan.returnedAt && (
                    <button
                      className="min-h-10 rounded-xl bg-primary px-4 text-xs font-medium text-primary-foreground disabled:opacity-60"
                      disabled={busyId === loan.id}
                      onClick={() => markReturned(loan.id)}
                      type="button"
                    >
                      Tandai kembali
                    </button>
                  )}
                </article>
              ))
            )}
          </div>
        </>
      )}
    </div>
  );
}
