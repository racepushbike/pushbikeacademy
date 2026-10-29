import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Masuk | Pushbike Academy",
};

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card p-7 shadow-sm sm:p-10">
        <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href="/">
          Pushbike Academy
        </Link>
        <h1 className="mt-7 text-3xl font-semibold tracking-tight">Masuk ke akun</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Kelola akademi dan komunitas pushbike Anda.
        </p>
        <Suspense fallback={null}>
          <LoginError searchParams={searchParams} />
        </Suspense>
        <AuthForm mode="login" />
      </section>
    </main>
  );
}

async function LoginError({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  if (error !== "auth_callback") return null;

  return (
    <p className="mt-5 rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
      Tautan verifikasi tidak berlaku. Daftar lagi atau masuk ke akun Anda.
    </p>
  );
}
