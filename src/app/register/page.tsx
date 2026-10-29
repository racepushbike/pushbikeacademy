import type { Metadata } from "next";
import Link from "next/link";
import { AuthForm } from "@/components/auth-form";

export const metadata: Metadata = {
  title: "Daftar | Pushbike Academy",
};

export default function RegisterPage() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-md rounded-3xl border border-border bg-card p-7 shadow-sm sm:p-10">
        <Link className="text-sm font-semibold uppercase tracking-[0.16em] text-primary" href="/">
          Pushbike Academy
        </Link>
        <h1 className="mt-7 text-3xl font-semibold tracking-tight">Buat akun</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          Daftar untuk mulai mengelola komunitas pushbike.
        </p>
        <AuthForm mode="register" />
      </section>
    </main>
  );
}
