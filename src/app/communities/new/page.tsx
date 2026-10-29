import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { CommunityCreateForm } from "@/components/community-create-form";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Buat komunitas | Pushbike Academy",
};

export default function NewCommunityPage() {
  return (
    <Suspense fallback={<main className="flex min-h-screen items-center justify-center px-5 py-12"><p className="text-sm text-muted-foreground">Memuat…</p></main>}>
      <NewCommunityContent />
    </Suspense>
  );
}

async function NewCommunityContent() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect("/login");

  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-border bg-card p-7 shadow-sm sm:p-10">
        <Link className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline" href="/dashboard">
          ← Kembali ke komunitas
        </Link>
        <p className="mt-8 text-sm font-semibold uppercase tracking-[0.16em] text-primary">Komunitas baru</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight">Mulai akademi Anda</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">
          Isi nama dan alamat komunitas. Trial gratis 30 hari dimulai setelah dibuat.
        </p>
        <CommunityCreateForm />
      </section>
    </main>
  );
}
