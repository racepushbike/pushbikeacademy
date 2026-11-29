import Link from "next/link";
import type { ReactNode } from "react";
import { BrandLogo } from "@/components/brand-logo";
import { ThemeToggle } from "@/components/theme-toggle";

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
    <main className="relative isolate flex min-h-[100svh] items-start justify-center overflow-hidden bg-[#fbfaf7] px-4 py-6 text-[#17211e] dark:bg-[#0f1512] dark:text-[#edf2ee] sm:items-center sm:px-5 sm:py-12">
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 size-64 rounded-full bg-[#f7d7a4]/45 blur-3xl dark:bg-[#e76245]/10" />
      <div aria-hidden="true" className="pointer-events-none absolute -bottom-28 -left-20 -z-10 size-72 rounded-full bg-[#d3e8d2]/65 blur-3xl dark:bg-[#476b4c]/15" />
      <section className={`my-auto w-full rounded-[1.75rem] border border-[#e9ede6] bg-white p-5 shadow-[0_24px_70px_-38px_rgba(35,57,45,.28)] dark:border-[#28352e] dark:bg-[#161f1b] dark:shadow-none sm:p-9 ${width === "wide" ? "max-w-lg" : "max-w-md"}`}>
        {backHref && backLabel ? (
          <Link className="inline-flex min-h-11 items-center text-sm font-semibold text-[#64716b] underline-offset-4 transition hover:text-[#e76245] hover:underline dark:text-[#9aa89e]" href={backHref}>
            {backLabel}
          </Link>
        ) : null}
        <div className={`flex items-center justify-between gap-3 ${backHref ? "mt-5" : ""}`}>
          <Link href="/" className="flex w-fit items-center gap-2.5" aria-label="Pushbike Academy Indonesia beranda">
            <BrandLogo />
          </Link>
          <ThemeToggle />
        </div>
        <p className="mt-7 text-xs font-extrabold uppercase tracking-[.18em] text-[#df6949]">{eyebrow}</p>
        <h1 className="mt-2 text-3xl font-black tracking-[-.04em] sm:text-[2.1rem]">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-[#748078] dark:text-[#9aa89e]">{description}</p>
        {children}
      </section>
    </main>
  );
}
