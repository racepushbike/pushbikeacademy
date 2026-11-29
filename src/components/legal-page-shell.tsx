import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Bike, Menu, ShieldCheck } from "lucide-react";
import { SiteFooter } from "@/components/site-footer";

export type LegalSection = {
  id: string;
  title: string;
  paragraphs?: readonly string[];
  bullets?: readonly {
    label?: string;
    text: string;
  }[];
  note?: string;
  links?: readonly {
    label: string;
    href: string;
    external?: boolean;
  }[];
};

type LegalPageShellProps = {
  eyebrow: string;
  title: string;
  description: string;
  lastUpdated: string;
  currentPath: "/privacy" | "/terms";
  sections: readonly LegalSection[];
};

const legalNavItems = [
  { href: "/privacy", label: "Kebijakan Privasi" },
  { href: "/terms", label: "Syarat Layanan" },
] as const;

export function LegalPageShell({
  eyebrow,
  title,
  description,
  lastUpdated,
  currentPath,
  sections,
}: LegalPageShellProps) {
  return (
    <main className="relative isolate flex min-h-screen flex-col overflow-x-clip bg-[#fbfaf7] text-[#17211e]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 -z-10 size-72 rounded-full bg-[#f7d7a4]/35 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-80 -z-10 size-72 rounded-full bg-[#d3e8d2]/45 blur-3xl"
      />

      <header className="relative z-20 mx-auto flex w-full max-w-7xl items-center justify-between gap-3 px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="flex items-center gap-3" aria-label="Pushbike Academy Indonesia beranda">
          <span className="flex size-10 items-center justify-center rounded-2xl bg-[#e76245] text-white shadow-sm">
            <Bike size={23} strokeWidth={2.4} />
          </span>
          <span className="flex flex-col leading-none">
            <span className="text-sm font-extrabold tracking-tight sm:text-base">
              PUSHBIKE<span className="text-[#e76245]">ACADEMY</span>
            </span>
            <span className="mt-1 text-[8px] font-bold tracking-[.24em] text-[#64716b]">INDONESIA</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-7 text-sm font-semibold text-[#64716b] md:flex" aria-label="Navigasi dokumen legal">
          <Link href="/" className="transition hover:text-[#17211e]">
            Beranda
          </Link>
          {legalNavItems.map((item) => {
            const isActive = item.href === currentPath;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={
                  isActive
                    ? "font-bold text-[#e76245]"
                    : "transition hover:text-[#17211e]"
                }
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2 sm:gap-3 md:flex">
          <Link
            href="/login"
            className="whitespace-nowrap rounded-xl px-3 py-2.5 text-sm font-bold text-[#46534d] transition hover:bg-white sm:px-4"
          >
            Masuk
          </Link>
          <Link
            href="/register"
            className="whitespace-nowrap rounded-xl bg-[#e76245] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:bg-[#d65337] sm:px-5"
          >
            Coba gratis
          </Link>
        </div>

        <details className="relative md:hidden">
          <summary
            aria-label="Buka menu"
            className="flex size-11 cursor-pointer list-none items-center justify-center rounded-xl border border-[#e1e6df] bg-white text-[#34413b] [&::-webkit-details-marker]:hidden"
          >
            <Menu aria-hidden="true" size={20} />
          </summary>
          <div className="absolute right-0 top-13 z-30 flex w-56 flex-col gap-1 rounded-2xl border border-[#e9ede6] bg-white p-2 shadow-xl">
            <Link href="/" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-[#46534d] hover:bg-[#f5f6f2]">
              Beranda
            </Link>
            {legalNavItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={item.href === currentPath ? "page" : undefined}
                className={`rounded-xl px-4 py-2.5 text-sm font-semibold hover:bg-[#f5f6f2] ${
                  item.href === currentPath ? "bg-[#fff4ef] font-bold text-[#e76245]" : "text-[#46534d]"
                }`}
              >
                {item.label}
              </Link>
            ))}
            <div className="my-1 border-t border-[#edf0eb]" />
            <Link href="/login" className="rounded-xl px-4 py-3 text-sm font-bold text-[#46534d] hover:bg-[#f5f6f2]">
              Masuk
            </Link>
            <Link
              href="/register"
              className="whitespace-nowrap rounded-xl bg-[#e76245] px-4 py-3 text-sm font-bold text-white hover:bg-[#d65337]"
            >
              Coba gratis
            </Link>
          </div>
        </details>
      </header>

      <div className="mx-auto w-full max-w-4xl flex-1 px-5 pb-16 pt-4 sm:px-8 sm:pb-20 sm:pt-8">
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#64716b] transition hover:text-[#e76245]"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Kembali ke beranda
        </Link>

        <section className="mt-4">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#dbe7da] bg-white/85 px-3.5 py-1.5 text-xs font-bold text-[#476b4c] shadow-sm">
            <ShieldCheck size={15} aria-hidden="true" />
            {eyebrow}
          </div>
          <h1 className="mt-4 text-3xl font-black leading-tight tracking-[-0.03em] sm:text-5xl">
            {title}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-7 text-[#64716b]">{description}</p>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-bold uppercase tracking-[0.12em] text-[#748078]">
              Terakhir diperbarui: {lastUpdated} · Part of{" "}
              <a
                className="text-[#e76245] underline-offset-4 hover:underline"
                href="https://racepushbike.com"
                rel="noopener noreferrer"
                target="_blank"
              >
                racepushbike.com
              </a>
            </p>
            <div className="inline-flex rounded-xl border border-[#e9ede6] bg-white p-1">
              {legalNavItems.map((item) => {
                const isActive = item.href === currentPath;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                      isActive
                        ? "bg-[#e76245] text-white shadow-sm"
                        : "text-[#64716b] hover:text-[#17211e]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        <nav
          aria-label="Daftar isi"
          className="mt-8 rounded-2xl border border-[#e9ede6] bg-[#eff4eb]/65 p-5 sm:p-6"
        >
          <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-[#476b4c]">
            Daftar Isi
          </p>
          <ol className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
            {sections.map((section, index) => (
              <li key={section.id}>
                <a
                  href={`#${section.id}`}
                  className="inline-flex items-baseline gap-2 font-semibold text-[#34413b] underline-offset-4 transition hover:text-[#e76245] hover:underline"
                >
                  <span className="text-xs font-extrabold tabular-nums text-[#df6949]">
                    {String(index + 1).padStart(2, "0")}.
                  </span>
                  <span>{section.title}</span>
                </a>
              </li>
            ))}
          </ol>
        </nav>

        <article className="mt-6 divide-y divide-[#edf0eb] rounded-[1.75rem] border border-[#e9ede6] bg-white px-5 py-3 shadow-[0_24px_70px_-42px_rgba(35,57,45,.25)] sm:px-10 sm:py-4">
          {sections.map((section, index) => (
            <section
              key={section.id}
              id={section.id}
              className="scroll-mt-8 py-6 sm:py-8"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-xs font-black tracking-[0.16em] text-[#e76245]">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <h2 className="text-xl font-extrabold tracking-tight text-[#17211e] sm:text-2xl">
                  {section.title}
                </h2>
              </div>

              {section.paragraphs && section.paragraphs.length > 0 && (
                <div className="mt-4 space-y-3 text-sm leading-7 text-[#46534d] sm:text-[15px]">
                  {section.paragraphs.map((paragraph, pIndex) => (
                    <p key={pIndex}>{paragraph}</p>
                  ))}
                </div>
              )}

              {section.bullets && section.bullets.length > 0 && (
                <ul className="mt-4 space-y-2.5 pl-5 text-sm leading-7 text-[#46534d] sm:text-[15px]">
                  {section.bullets.map((bullet, bIndex) => (
                    <li key={bIndex} className="list-disc marker:text-[#e76245]">
                      {bullet.label ? (
                        <>
                          <strong className="font-bold text-[#17211e]">{bullet.label}: </strong>
                          {bullet.text}
                        </>
                      ) : (
                        bullet.text
                      )}
                    </li>
                  ))}
                </ul>
              )}

              {section.note && (
                <p className="mt-5 rounded-2xl border border-[#dbe7da] bg-[#eff5ee]/75 px-4 py-3 text-sm font-medium leading-6 text-[#355439]">
                  {section.note}
                </p>
              )}

              {section.links && section.links.length > 0 && (
                <div className="mt-5 flex flex-wrap gap-3">
                  {section.links.map((link) =>
                    link.external ? (
                      <a
                        key={link.href}
                        href={link.href}
                        rel="noopener noreferrer"
                        target="_blank"
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d9ded8] bg-[#fbfaf7] px-4 py-2 text-sm font-bold text-[#17211e] transition hover:border-[#e76245] hover:text-[#e76245]"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight size={16} aria-hidden="true" />
                      </a>
                    ) : (
                      <Link
                        key={link.href}
                        href={link.href}
                        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#d9ded8] bg-[#fbfaf7] px-4 py-2 text-sm font-bold text-[#17211e] transition hover:border-[#e76245] hover:text-[#e76245]"
                      >
                        {link.label}
                      </Link>
                    ),
                  )}
                </div>
              )}
            </section>
          ))}
        </article>
      </div>

      <SiteFooter />
    </main>
  );
}
