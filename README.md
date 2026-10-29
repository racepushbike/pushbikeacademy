# Pushbike Academy

Sistem web untuk mengelola akademi pushbike dan komunitasnya dalam satu platform.

## Teknologi

- Next.js App Router, TypeScript, dan Tailwind CSS
- shadcn/ui
- Supabase melalui `@supabase/ssr`

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka `http://localhost:3000`.

Jalankan Supabase lokal untuk menguji migrasi dan kebijakan akses:

```bash
npx supabase start
npx supabase db reset
npx supabase test db
```

Perintah lokal memerlukan Docker Desktop. Perintah `db reset` hanya mengubah database lokal.

## Pemeriksaan

```bash
npm run lint
npm run typecheck
npm run build
```

Kerangka ini belum memiliki framework tes untuk aplikasi. Pemeriksaan akses database ada di `supabase/tests/rls_test.sql` dan dijalankan dengan Supabase CLI.

## Supabase

Simpan Project URL dan public API key di `.env.local`. Gunakan publishable key bila tersedia. Key `anon` lama juga didukung selama masa transisi. Jangan gunakan service role atau secret key di browser.

## Dokumen

- [PRD](docs/PRD.md): tujuan produk, peran, fase, dan kriteria sukses.
- [DATABASE](docs/DATABASE.md): skema dan kamus data.
- [ACCESS-RULES](docs/ACCESS-RULES.md): aturan akses dan RLS.
- [BUSINESS-RULES](docs/BUSINESS-RULES.md): trial dan aturan bisnis.
- [0001_core_schema.sql](docs/0001_core_schema.sql): draf skema awal; migrasi yang dijalankan ada di `supabase/migrations/`.
