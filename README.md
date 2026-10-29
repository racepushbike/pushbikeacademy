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

## Pemeriksaan

```bash
npm run lint
npm run typecheck
npm run build
```

Kerangka ini belum memiliki framework tes.

## Supabase

Simpan Project URL dan public API key di `.env.local`. Gunakan publishable key bila tersedia. Key `anon` lama juga didukung selama masa transisi. Jangan gunakan service role atau secret key di browser.

## Dokumen

- [PRD](docs/PRD.md): tujuan produk, peran, fase, dan kriteria sukses.
