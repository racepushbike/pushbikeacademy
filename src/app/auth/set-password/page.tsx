import type { Metadata } from "next";
import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { SetPasswordForm } from "@/components/set-password-form";
import { ThemeToggle } from "@/components/theme-toggle";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Buat kata sandi | Pushbike Academy Indonesia" };

export default function SetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={<main className="community-theme flex min-h-screen items-center justify-center bg-background px-5 text-foreground"><p className="text-sm text-muted-foreground">Memuat…</p></main>}>
      <SetPasswordContent searchParams={searchParams} />
    </Suspense>
  );
}

async function SetPasswordContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  await connection();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect("/login");

  const requestedPath = (await searchParams).next ?? "/dashboard";
  const nextPath = requestedPath.startsWith("/")
    && !requestedPath.startsWith("//")
    && !requestedPath.includes("\\")
    ? requestedPath
    : "/dashboard";

  return (
    <main className="community-theme flex min-h-screen items-center justify-center bg-background px-5 py-10 text-foreground">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Pushbike Academy Indonesia</p>
          <ThemeToggle />
        </div>
        <h1 className="mt-4 text-2xl font-semibold tracking-tight">Buat kata sandi</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">Atur kata sandi untuk menyelesaikan undangan dan masuk ke komunitas.</p>
        <SetPasswordForm nextPath={nextPath} />
      </section>
    </main>
  );
}
