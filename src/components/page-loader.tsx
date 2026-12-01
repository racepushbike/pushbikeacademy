/*
From Uiverse.io by SchawnnahJ - https://uiverse.io/SchawnnahJ/tough-baboon-87
MIT License, Copyright (c) SchawnnahJ
*/

import styles from "./page-loader.module.css";

export function PageLoader({ label = "Memuat…" }: { label?: string }) {
  return (
    <main className="community-theme flex min-h-screen flex-col items-center justify-center gap-6 bg-background px-5 py-16 text-foreground">
      <div aria-hidden="true" className={styles.loader} />
      <p className="text-sm font-medium text-muted-foreground">{label}</p>
    </main>
  );
}
