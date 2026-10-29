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
          Fondasi aplikasi siap. Fitur akan dibangun bertahap sesuai dokumen produk.
        </p>
      </section>
    </main>
  );
}
