"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { getSafeNextPath } from "@/lib/auth/redirect";

export function GoogleAuthButton({ nextPath }: { nextPath: string }) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function startGoogleSignIn() {
    setIsSubmitting(true);
    setErrorMessage("");

    try {
      const callback = new URL("/auth/callback", window.location.origin);
      callback.searchParams.set("next", getSafeNextPath(nextPath));
      callback.searchParams.set("flow", "google");
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: callback.toString() },
      });

      if (error) {
        setErrorMessage("Masuk dengan Google belum berhasil. Coba lagi.");
        setIsSubmitting(false);
      }
    } catch {
      setErrorMessage("Koneksi belum siap. Periksa pengaturan Supabase, lalu coba lagi.");
      setIsSubmitting(false);
    }
  }

  return (
    <div className="mt-6 space-y-3">
      <button
        className="inline-flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-[#d9ded8] bg-white px-5 font-semibold text-[#17211e] transition hover:bg-[#f5f4ef] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#2e3d35] dark:bg-[#1b2420] dark:text-[#edf2ee] dark:hover:bg-[#222e28]"
        disabled={isSubmitting}
        onClick={startGoogleSignIn}
        type="button"
      >
        <GoogleMark />
        {isSubmitting ? "Menghubungkan ke Google…" : "Masuk dengan Google"}
      </button>
      {errorMessage && (
        <p aria-live="polite" className="rounded-xl border border-[#f2c7bb] bg-[#fff0e7] px-4 py-3 text-sm text-[#a74330] dark:border-[#5a2b20] dark:bg-[#2d1814] dark:text-[#f8a998]">
          {errorMessage}
        </p>
      )}
    </div>
  );
}

function GoogleMark() {
  return (
    <svg aria-hidden="true" className="h-5 w-5" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z" transform="translate(0 5)" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.47-4.73 7.16l7.63 5.92c4.45-4.1 7.14-10.14 7.14-17.55Z" />
      <path fill="#FBBC05" d="M10.54 28.59a14.4 14.4 0 0 1 0-9.18l-7.98-6.19a23.9 23.9 0 0 0 0 21.56l7.98-6.19Z" transform="translate(0 5)" />
      <path fill="#34A853" d="M24 48c6.47 0 11.9-2.13 15.85-5.9l-7.63-5.92c-2.12 1.42-4.84 2.27-8.22 2.27-6.26 0-11.57-4.22-13.46-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48Z" transform="translate(0 -5)" />
    </svg>
  );
}
