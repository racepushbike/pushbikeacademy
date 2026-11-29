import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { CommunityCreateForm } from "@/components/community-create-form";
import { AccountPageShell } from "@/components/account-page-shell";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Buat komunitas | Pushbike Academy Indonesia",
};

export default function NewCommunityPage() {
  return (
    <Suspense fallback={<main className="flex min-h-[100svh] items-center justify-center bg-[#fbfaf7] px-4 py-8 dark:bg-[#0f1512] sm:px-5 sm:py-12"><p className="text-sm text-[#748078] dark:text-[#9aa89e]">Memuat…</p></main>}>
      <NewCommunityContent />
    </Suspense>
  );
}

async function NewCommunityContent() {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect("/login");

  return (
    <AccountPageShell
      backHref="/dashboard"
      backLabel="← Kembali ke komunitas"
      description="Isi nama dan alamat komunitas. Trial gratis 30 hari dimulai setelah dibuat."
      eyebrow="Komunitas baru"
      title="Mulai akademi Anda"
      width="wide"
    >
        <CommunityCreateForm />
    </AccountPageShell>
  );
}
