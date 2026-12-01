"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarCheck2,
  ClipboardCheck,
  Clock,
  Heart,
  Home,
  NotebookPen,
  UserCheck,
  UsersRound,
  WalletCards,
} from "lucide-react";

type CommunityBottomNavProps = {
  communityId: string;
  isAdmin: boolean;
  isCoach: boolean;
  isParent: boolean;
};

export function CommunityBottomNav({
  communityId,
  isAdmin,
  isCoach,
  isParent,
}: CommunityBottomNavProps) {
  const pathname = usePathname();
  const base = `/communities/${communityId}`;

  // Sembunyikan bottom nav di halaman pendaftaran mandiri publik
  if (pathname === `${base}/register`) return null;

  const items = isAdmin
    ? [
        { href: base, label: "Beranda", icon: Home, exact: true },
        { href: `${base}/students`, label: "Rider", icon: UsersRound },
        { href: `${base}/attendance`, label: "Absensi", icon: CalendarCheck2 },
        { href: `${base}/registrations`, label: "Daftar", icon: UserCheck },
        { href: `${base}/billing`, label: "Iuran", icon: WalletCards },
      ]
    : isCoach
      ? [
          { href: base, label: "Beranda", icon: Home, exact: true },
          { href: `${base}/attendance`, label: "Absensi", icon: CalendarCheck2 },
          { href: `${base}/assessments`, label: "Nilai", icon: ClipboardCheck },
          { href: `${base}/coaching`, label: "Catatan", icon: NotebookPen },
          { href: `${base}/progress`, label: "Progres", icon: Heart },
        ]
      : isParent
        ? [
            { href: base, label: "Beranda", icon: Home, exact: true },
            { href: `${base}/progress`, label: "Progres", icon: Heart },
            { href: `${base}/schedule`, label: "Jadwal", icon: Clock },
            { href: `${base}/billing`, label: "Iuran", icon: WalletCards },
          ]
        : [];

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Navigasi bawah mobile"
      className="community-theme fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/85 sm:hidden print:hidden"
    >
      <div
        className="mx-auto grid max-w-md pb-[env(safe-area-inset-bottom)]"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map(({ href, label, icon: Icon, exact }) => {
          const active = exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              className={`flex min-h-14 flex-col items-center justify-center gap-1 px-1 text-[11px] font-semibold transition ${
                active
                  ? "text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
              href={href}
              key={href}
            >
              <Icon size={20} strokeWidth={active ? 2.4 : 1.9} />
              <span className="truncate">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
