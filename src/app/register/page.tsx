import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth-form";
import { AccountPageShell } from "@/components/account-page-shell";
import { getSafeNextPath } from "@/lib/auth/redirect";

export const metadata: Metadata = {
  title: "Daftar | Pushbike Academy Indonesia",
};

export default function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <Suspense fallback={null}>
      <RegisterContent searchParams={searchParams} />
    </Suspense>
  );
}

async function RegisterContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  return (
    <AccountPageShell
      description="Buat akun pengurus untuk mendirikan dan mengelola komunitas pushbike."
      eyebrow="Untuk pengurus komunitas"
      title="Daftar pengelola komunitas"
    >
      <AuthForm mode="register" nextPath={getSafeNextPath(params.next)} />
    </AccountPageShell>
  );
}
