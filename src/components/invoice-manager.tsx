"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export type InvoiceStatus = "unpaid" | "paid" | "void";

export type InvoiceStudentOption = {
  id: string;
  name: string;
};

export type InvoiceRecord = {
  id: string;
  studentId: string;
  studentName: string;
  studentIsActive: boolean;
  parentPhone: string | null;
  title: string;
  amount: number;
  dueDate: string | null;
  status: InvoiceStatus;
  paidAt: string | null;
};

type InvoiceManagerProps = {
  communityId: string;
  invoices: InvoiceRecord[];
  students: InvoiceStudentOption[];
  isAdmin: boolean;
  canWrite: boolean;
  today: string;
};

function formatCurrency(amount: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDate(date: string) {
  return new Date(`${date}T00:00:00.000Z`).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

function statusLabel(invoice: InvoiceRecord, today: string) {
  if (invoice.status === "paid") return "Lunas";
  if (invoice.status === "void") return "Dibatalkan";
  if (invoice.dueDate && invoice.dueDate < today) return "Terlambat";
  return "Belum lunas";
}

function getWhatsAppUrl(invoice: InvoiceRecord) {
  if (!invoice.parentPhone) return null;

  const rawPhone = invoice.parentPhone.trim();
  const digits = rawPhone.replace(/\D/g, "");
  if (!digits) return null;

  const phone = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62") || rawPhone.startsWith("+")
      ? digits
      : digits.startsWith("8")
        ? `62${digits}`
        : digits;
  const dueDateText = invoice.dueDate ? ` Jatuh tempo ${formatDate(invoice.dueDate)}.` : "";
  const message = `Halo, kami mengingatkan iuran ${invoice.title} untuk Rider ${invoice.studentName} sebesar ${formatCurrency(invoice.amount)}.${dueDateText}`;

  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

export function InvoiceManager({
  communityId,
  invoices,
  students,
  isAdmin,
  canWrite,
  today,
}: InvoiceManagerProps) {
  const router = useRouter();
  const [studentId, setStudentId] = useState("");
  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function createInvoice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    const invoiceTitle = title.trim();
    if (!invoiceTitle) {
      setErrorMessage("Masukkan nama tagihan.");
      return;
    }

    const amountInRupiah = Number(amount);
    if (!Number.isSafeInteger(amountInRupiah) || amountInRupiah < 1) {
      setErrorMessage("Masukkan jumlah tagihan dalam rupiah, minimal Rp1.");
      return;
    }

    setIsCreating(true);
    try {
      const { error } = await createClient().from("invoices").insert({
        community_id: communityId,
        student_id: studentId,
        title: invoiceTitle,
        amount: amountInRupiah,
        due_date: dueDate || null,
        status: "unpaid",
      });

      if (error) {
        setErrorMessage("Tagihan belum berhasil dibuat. Periksa data lalu coba lagi.");
        return;
      }

      setStudentId("");
      setTitle("");
      setAmount("");
      setDueDate("");
      setSuccessMessage("Tagihan berhasil dibuat.");
      router.refresh();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa jaringan, lalu coba lagi.");
    } finally {
      setIsCreating(false);
    }
  }

  async function updateInvoiceStatus(invoice: InvoiceRecord, status: InvoiceStatus) {
    const actionLabel = status === "paid" ? "Tandai lunas" : status === "unpaid" ? "Koreksi menjadi belum lunas" : "Batalkan tagihan";
    if (!window.confirm(`${actionLabel}: ${invoice.title} untuk ${invoice.studentName}?`)) return;

    setErrorMessage("");
    setSuccessMessage("");
    setUpdatingId(invoice.id);
    try {
      const { error } = await createClient()
        .from("invoices")
        .update({
          status,
          paid_at: status === "paid" ? new Date().toISOString() : null,
        })
        .eq("community_id", communityId)
        .eq("id", invoice.id);

      if (error) {
        setErrorMessage("Status tagihan belum berhasil diubah. Coba lagi.");
        return;
      }

      setSuccessMessage("Status tagihan berhasil diperbarui.");
      router.refresh();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa jaringan, lalu coba lagi.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <div className="mt-8 space-y-8">
      {isAdmin && canWrite && (
        <form className="rounded-2xl border border-border bg-card p-5 sm:p-6" onSubmit={createInvoice}>
          <h2 className="font-semibold">Buat tagihan</h2>
          {students.length > 0 ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-medium">
                Rider
                <select
                  className="h-11 rounded-xl border border-input bg-background px-3"
                  disabled={isCreating}
                  onChange={(event) => setStudentId(event.target.value)}
                  required
                  value={studentId}
                >
                  <option value="">Pilih Rider</option>
                  {students.map((student) => (
                    <option key={student.id} value={student.id}>{student.name}</option>
                  ))}
                </select>
              </label>

              <label className="grid gap-2 text-sm font-medium">
                Nama tagihan
                <input
                  className="h-11 rounded-xl border border-input bg-background px-3"
                  disabled={isCreating}
                  maxLength={120}
                  onChange={(event) => setTitle(event.target.value)}
                  required
                  value={title}
                />
              </label>

              <label className="grid gap-2 text-sm font-medium">
                Jumlah (rupiah)
                <input
                  className="h-11 rounded-xl border border-input bg-background px-3"
                  disabled={isCreating}
                  min={1}
                  onChange={(event) => setAmount(event.target.value)}
                  required
                  step={1}
                  type="number"
                  value={amount}
                />
              </label>

              <label className="grid gap-2 text-sm font-medium">
                Jatuh tempo <span className="font-normal text-muted-foreground">(opsional)</span>
                <input
                  className="h-11 rounded-xl border border-input bg-background px-3"
                  disabled={isCreating}
                  onChange={(event) => setDueDate(event.target.value)}
                  type="date"
                  value={dueDate}
                />
              </label>
            </div>
          ) : (
            <p className="mt-3 rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
              Belum ada Rider aktif. Tambahkan Rider sebelum membuat tagihan.
            </p>
          )}

          <button
            className="mt-5 h-11 rounded-xl bg-primary px-5 text-sm font-medium text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={isCreating || students.length === 0}
            type="submit"
          >
            {isCreating ? "Menyimpan…" : "Buat tagihan"}
          </button>
        </form>
      )}

      <section aria-labelledby="invoice-list-heading">
        <div>
          <h2 className="text-lg font-semibold" id="invoice-list-heading">Daftar tagihan</h2>
          <p className="mt-1 text-sm text-muted-foreground">{invoices.length} tagihan</p>
        </div>

        {invoices.length > 0 ? (
          <div className="mt-4 space-y-3">
            {invoices.map((invoice) => {
              const label = statusLabel(invoice, today);
              const whatsAppUrl = getWhatsAppUrl(invoice);
              return (
                <article className="rounded-2xl border border-border bg-card p-5 sm:p-6" key={invoice.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold">{invoice.title}</h3>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {invoice.studentName}{!invoice.studentIsActive && " · Rider nonaktif"}
                      </p>
                    </div>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium ${invoice.status === "paid" ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200" : invoice.status === "void" ? "bg-muted text-muted-foreground" : label === "Terlambat" ? "bg-destructive/10 text-destructive" : "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200"}`}>
                      {label}
                    </span>
                  </div>

                  <p className="mt-4 text-xl font-semibold">{formatCurrency(invoice.amount)}</p>
                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                    {invoice.dueDate && <span>Jatuh tempo {formatDate(invoice.dueDate)}</span>}
                    {invoice.paidAt && <span>Dibayar {new Date(invoice.paidAt).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta" })}</span>}
                  </div>

                  {isAdmin && canWrite && (
                    <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-4">
                      {invoice.status === "unpaid" && (
                        <>
                          <button
                            className="min-h-10 rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground disabled:opacity-60"
                            disabled={updatingId === invoice.id}
                            onClick={() => updateInvoiceStatus(invoice, "paid")}
                            type="button"
                          >
                            Tandai lunas
                          </button>
                          <button
                            className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-muted-foreground disabled:opacity-60"
                            disabled={updatingId === invoice.id}
                            onClick={() => updateInvoiceStatus(invoice, "void")}
                            type="button"
                          >
                            Batalkan tagihan
                          </button>
                          {whatsAppUrl ? (
                            <a
                              className="inline-flex min-h-10 items-center rounded-xl border border-border px-4 text-sm font-medium transition hover:bg-muted"
                              href={whatsAppUrl}
                              rel="noopener noreferrer"
                              target="_blank"
                            >
                              Buka WhatsApp
                            </a>
                          ) : (
                            <span className="inline-flex min-h-10 items-center px-2 text-xs text-muted-foreground">
                              Nomor WhatsApp orang tua belum diisi.
                            </span>
                          )}
                        </>
                      )}
                      {invoice.status === "paid" && (
                        <button
                          className="min-h-10 rounded-xl border border-border px-4 text-sm font-medium text-muted-foreground disabled:opacity-60"
                          disabled={updatingId === invoice.id}
                          onClick={() => updateInvoiceStatus(invoice, "unpaid")}
                          type="button"
                        >
                          Koreksi jadi belum lunas
                        </button>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        ) : (
          <div className="mt-4 rounded-2xl border border-dashed border-border bg-card p-8 text-center">
            <p className="font-medium">Belum ada tagihan</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {isAdmin ? "Tagihan yang dibuat akan tampil di sini." : "Belum ada tagihan untuk Rider Anda."}
            </p>
          </div>
        )}
      </section>

      {errorMessage && (
        <p aria-live="polite" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
          {errorMessage}
        </p>
      )}
      {successMessage && (
        <p aria-live="polite" className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-100">
          {successMessage}
        </p>
      )}
    </div>
  );
}
