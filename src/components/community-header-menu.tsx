"use client";

import Link from "next/link";
import { Menu, X } from "lucide-react";
import { useState } from "react";
import { signOut } from "@/app/actions/auth";
import { ThemeToggle } from "@/components/theme-toggle";

export function CommunityHeaderMenu() {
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
        <div className="absolute right-0 top-12 z-30 w-52 rounded-2xl border border-border bg-card p-2 shadow-lg">
          <Link
            className="flex min-h-11 items-center rounded-xl px-3 text-sm font-medium text-foreground transition hover:bg-muted"
            href="/dashboard"
            onClick={() => setOpen(false)}
          >
            Daftar komunitas
          </Link>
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
