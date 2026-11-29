import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-[#e9ede6] bg-white px-5 py-7 sm:px-8 lg:px-12">
      <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1.5">
          <Link href="/" className="flex w-fit flex-col text-sm font-extrabold leading-none tracking-tight">
            <span>
              PUSHBIKE<span className="text-[#e76245]">ACADEMY</span>
            </span>
            <span className="mt-1 text-[8px] tracking-[.24em] text-[#64716b]">INDONESIA</span>
          </Link>
          <p className="text-xs text-[#68736b]">
            Part of{" "}
            <a
              className="font-bold text-[#46534d] underline decoration-[#d9ded8] underline-offset-4 transition hover:text-[#e76245] hover:decoration-[#e76245]"
              href="https://racepushbike.com"
              rel="noopener noreferrer"
              target="_blank"
            >
              racepushbike.com
            </a>
          </p>
        </div>
        <p className="text-xs text-[#68736b]">Untuk pengurus, coach, dan orang tua Rider.</p>
        <nav aria-label="Tautan footer" className="flex flex-wrap gap-x-4 gap-y-2 text-xs font-bold text-[#64716b]">
          <Link href="/login" className="hover:text-[#e76245]">
            Masuk
          </Link>
          <Link href="/register" className="hover:text-[#e76245]">
            Coba gratis
          </Link>
          <Link href="/privacy" className="hover:text-[#e76245]">
            Kebijakan Privasi
          </Link>
          <Link href="/terms" className="hover:text-[#e76245]">
            Syarat Layanan
          </Link>
        </nav>
      </div>
    </footer>
  );
}
