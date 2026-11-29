"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export function SetPasswordForm({ nextPath }: { nextPath: string }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setIsSubmitting(true);
    const form = new FormData(event.currentTarget);
    const password = String(form.get("password") ?? "");
    const confirmation = String(form.get("confirmation") ?? "");

    if (password.length < 8) {
      setMessage("Kata sandi harus terdiri dari minimal 8 karakter.");
      setIsSubmitting(false);
      return;
    }
    if (password !== confirmation) {
      setMessage("Kata sandi dan konfirmasinya belum sama.");
      setIsSubmitting(false);
      return;
    }

    const { error } = await createClient().auth.updateUser({ password });
    if (error) {
      setMessage("Kata sandi belum berhasil disimpan. Coba lagi.");
      setIsSubmitting(false);
      return;
    }

    router.replace(nextPath);
    router.refresh();
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit}>
      <label className="block space-y-2 text-sm font-medium">
        Kata sandi baru
        <input autoComplete="new-password" className="h-12 w-full rounded-xl border border-input bg-background px-4" minLength={8} name="password" required type="password" />
      </label>
      <label className="block space-y-2 text-sm font-medium">
        Ulangi kata sandi
        <input autoComplete="new-password" className="h-12 w-full rounded-xl border border-input bg-background px-4" minLength={8} name="confirmation" required type="password" />
      </label>
      {message && <p aria-live="polite" className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">{message}</p>}
      <button className="h-12 w-full rounded-xl bg-primary px-5 font-semibold text-primary-foreground disabled:opacity-60" disabled={isSubmitting} type="submit">
        {isSubmitting ? "Menyimpan…" : "Simpan kata sandi"}
      </button>
    </form>
  );
}
