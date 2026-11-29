import Link from "next/link";
import { Bike } from "lucide-react";
import type { ReactNode } from "react";

type AccountPageShellProps = {
  children: ReactNode;
  backHref?: string;
  backLabel?: string;
  description: string;
  eyebrow: string;
  title: string;
  width?: "default" | "wide";
};

export function AccountPageShell({
  children,
  backHref,
  backLabel,
  description,
  eyebrow,
  title,
  width = "default",
}: AccountPageShellProps) {
  return (
    <main className="relative isolate flex min-h-[100svh] items-start justify-center overflow-hidden bg-[#fbfaf7] px-4 py-6 text-[#17211e] sm:items-center sm:px-5 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 size-64 rounded-full bg-[#f7d7a4]/45 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 size-72 rounded-full bg-[#d3e8d2]/65 blur-3xl" />
      <section className={`my-auto w-full rounded-[1.75rem] border border-[#e9ede6] bg-white p-5 shadow-[0_24px_70px_-38px_rgba(35,57,45,.28)] sm:p-9 ${width === "wide" ? "max-w-lg" : "max-w-md"}`}>
        {backHref && backLabel ? (
          <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-[#64716b] underline-offset-4 transition hover:text-[#e76245] hover:underline" href={backHref}>
            {backLabel}
          </Link>
        ) : null}
        <Link href="/" className={`flex w-fit items-center gap-3 ${backHref ? "mt-5" : ""}`} aria-label="Pushbike Academy Indonesia beranda">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-[#e76245] text-white shadow-sm">
            <Bike size={22} strokeWidth={2.4} />
          </span>
          <span className="flex flex-col leading-none"><span className="text-sm font-extrabold tracking-tight">PUSHBIKE<span className="text-[#e76245]">ACADEMY</span></span><span className="mt-1 text-[8px] font-bold tracking-[.24em] text-[#64716b]">INDONESIA</span></span>
        </Link>
        <p className="mt-7 text-xs font-extrabold uppercase tracking-[.18em] text-[#df6949]">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-black tracking-[-.04em] sm:text-[2.1rem]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#748078]">{description}</p>
        {children}
      </section>
    </main>
  );
}
