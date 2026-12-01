"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { signOut } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";

type DashboardHeaderMenuProps = {
  isPlatformAdmin: boolean;
  isParentOnly: boolean;
  pendingPlanRequestsCount?: number;
};

export function DashboardHeaderMenu({
  isPlatformAdmin,
  isParentOnly,
  pendingPlanRequestsCount = 0,
}: DashboardHeaderMenuProps) {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative flex items-center gap-2">
      <ThemeToggle />
      <button
        aria-expanded={open}
        aria-label="Menu navigasi"
        className="inline-flex size-11 items-center justify-center rounded-xl border border-border bg-card text-foreground transition hover:bg-muted"
        onClick={() => setOpen((v) => !v)}
        type="button"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && (
        <div className="absolute right-0 top-12 z-30 w-60 rounded-2xl border border-border bg-card p-2 shadow-lg">
          {isParentOnly && (
            <Link
              className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
              href="/children"
              onClick={() => setOpen(false)}
            >
              Profil anak &amp; pendaftaran
            </Link>
          )}
          {isPlatformAdmin && (
            <>
              <Link
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/communities"
                onClick={() => setOpen(false)}
              >
                Komunitas platform
              </Link>
              <Link
                className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/communities#plan-requests"
                onClick={() => setOpen(false)}
              >
                <span>Permintaan paket</span>
                {pendingPlanRequestsCount > 0 && (
                  <span className="rounded-full bg-primary px-2 py-0.5 text-xs font-bold text-primary-foreground">
                    {pendingPlanRequestsCount}
                  </span>
                )}
              </Link>
              <Link
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/templates"
                onClick={() => setOpen(false)}
              >
                Template platform
              </Link>
              <Link
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/billing"
                onClick={() => setOpen(false)}
              >
                Pendapatan platform
              </Link>
              <Link
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/plans"
                onClick={() => setOpen(false)}
              >
                Paket &amp; Harga
              </Link>
              <Link
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/announcements"
                onClick={() => setOpen(false)}
              >
                Pengumuman platform
              </Link>
              <Link
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/exercises"
                onClick={() => setOpen(false)}
              >
                Bank latihan global
              </Link>
              <Link
                className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
                href="/platform/audit-logs"
                onClick={() => setOpen(false)}
              >
                Log audit
              </Link>
            </>
          )}
          <form action={signOut}>
            <button
              className="flex min-h-11 w-full items-center rounded-xl px-3 text-left text-sm font-medium text-destructive transition hover:bg-destructive/10"
              type="submit"
            >
              Keluar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
