"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { addCoachToCommunity } from "@/app/actions/community-members";
import { createClient } from "@/lib/supabase/client";

type CommunityRole = "coach" | "parent";

type CommunityMemberLinkFormProps = {
  communityId: string;
  role: CommunityRole;
  canWrite: boolean;
};

export function CommunityMemberLinkForm({ communityId, role, canWrite }: CommunityMemberLinkFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");
  const isCoach = role === "coach";
  const title = isCoach ? "Tambahkan pelatih" : "Tautkan akun orang tua";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    try {
      if (isCoach) {
        const formData = new FormData(event.currentTarget);
        formData.set("communityId", communityId);
        const result = await addCoachToCommunity(formData);
        if (!result.ok) {
          setErrorMessage(result.message);
          return;
        }

        setEmail("");
        setFullName("");
        setSuccessMessage(result.status === "invited"
          ? "Undangan terkirim. Pelatih akan menerima email untuk membuat kata sandi."
          : result.status === "resent"
            ? "Tautan baru terkirim. Minta pelatih memakai email terbaru untuk membuat kata sandi."
          : "Akun pelatih yang sudah terdaftar berhasil ditautkan.");
        router.refresh();
        return;
      }

      const supabase = createClient();
      const { data, error } = await supabase.rpc("link_community_member", {
        p_community_id: communityId,
        p_email: email.trim(),
        p_role: role,
      });

      if (error || !data) {
        setErrorMessage(error?.code === "P0002"
          ? "Akun belum ditemukan. Minta pengguna mendaftar dulu, lalu coba lagi."
          : "Akun orang tua belum berhasil ditautkan. Coba lagi.");
        return;
      }

      setEmail("");
      setSuccessMessage("Akun orang tua berhasil ditautkan.");
      router.refresh();
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa pengaturan Supabase, lalu coba lagi.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form className="rounded-2xl border border-border bg-card p-5 sm:p-6" onSubmit={handleSubmit}>
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-muted-foreground">
          {isCoach
            ? "Isi nama dan email pelatih. Akun yang sudah ada akan ditautkan; jika belum ada, kami kirim undangan untuk membuat kata sandi."
            : "Orang tua perlu membuat akun terlebih dahulu. Formulir ini tidak mengirim undangan email."}
        </p>
      </div>

      {isCoach && (
        <label className="mt-4 block space-y-2 text-sm font-medium">
          Nama lengkap pelatih
          <input
            autoComplete="name"
            className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            disabled={!canWrite || isSubmitting}
            maxLength={120}
            minLength={2}
            name="fullName"
            onChange={(event) => setFullName(event.target.value)}
            required
            value={fullName}
          />
        </label>
      )}

      <label className="mt-4 block space-y-2 text-sm font-medium">
        {isCoach ? "Email pelatih" : "Email akun orang tua"}
        <input
          autoComplete="email"
          className="h-11 w-full rounded-xl border border-input bg-background px-4 outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
          disabled={!canWrite || isSubmitting}
          name="email"
          onChange={(event) => setEmail(event.target.value)}
          required
          type="email"
          value={email}
        />
      </label>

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

      <button
        className="mt-4 inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-medium text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-60"
        disabled={!canWrite || isSubmitting}
        type="submit"
      >
        {isSubmitting ? (isCoach ? "Memproses…" : "Menautkan…") : (isCoach ? "Tambahkan pelatih" : "Tautkan akun")}
      </button>
    </form>
  );
}
