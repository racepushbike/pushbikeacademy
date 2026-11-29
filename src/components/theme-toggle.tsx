"use client";

import { Moon, Sun } from "lucide-react";

type ThemeToggleProps = {
  className?: string;
};

/**
 * Toggles light/dark mode on the document root and persists the preference.
 * Uses CSS dark-variant classes for icons to stay hydration-safe without extra state.
 */
export function ThemeToggle({ className = "" }: ThemeToggleProps) {
  function handleToggle() {
    const root = document.documentElement;
    const nextIsDark = !root.classList.contains("dark");
    root.classList.toggle("dark", nextIsDark);
    root.style.colorScheme = nextIsDark ? "dark" : "light";
    try {
      localStorage.setItem("theme", nextIsDark ? "dark" : "light");
    } catch {
      // Ignore storage errors in restricted browsing contexts.
    }
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label="Ubah mode terang atau gelap"
      title="Ubah mode terang atau gelap"
      className={`print-hidden inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-[#e1e6df] bg-white/90 text-[#34413b] shadow-sm transition hover:border-[#aab9aa] hover:bg-white dark:border-[#28352e] dark:bg-[#161f1b] dark:text-[#edf2ee] dark:hover:border-[#3c4f44] dark:hover:bg-[#1e2a23] ${className}`}
    >
      <Moon aria-hidden="true" size={18} className="block dark:hidden" />
      <Sun aria-hidden="true" size={18} className="hidden dark:block" />
    </button>
  );
}
