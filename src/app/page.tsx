import Link from "next/link";

export default function Home() {
  return (
    <main className="flex min-h-screen items-center justify-center px-5 py-12">
      <section className="w-full max-w-3xl rounded-3xl border border-border bg-card p-8 shadow-sm sm:p-12">
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-primary">
          Pushbike Academy
        </p>
        <h1 className="mt-5 text-3xl font-semibold tracking-tight sm:text-5xl">
          Akademi pushbike dalam satu tempat.
        </h1>
        <p className="mt-4 max-w-xl text-base leading-7 text-muted-foreground">
          Kelola komunitas, tim pelatih, peserta, dan perkembangan akademi.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <Link className="inline-flex h-12 items-center justify-center rounded-xl bg-primary px-6 font-medium text-primary-foreground transition hover:bg-primary/85" href="/register">
            Buat akun
          </Link>
          <Link className="inline-flex h-12 items-center justify-center rounded-xl border border-border px-6 font-medium transition hover:bg-muted" href="/login">
            Masuk
          </Link>
        </div>
      </section>
    </main>
  );
}
