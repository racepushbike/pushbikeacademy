import { PageLoader } from "@/components/page-loader";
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
    <Suspense fallback={<PageLoader label="Memuat…" />}>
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
