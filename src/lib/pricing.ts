export type PublicPlanInfo = {
  code: "trial" | "komunitas" | "akademi" | "custom";
  name: string;
  badge?: string;
  description: string;
  monthlyPriceIdr: number | null;
  regularMonthlyPriceIdr: number | null;
  maxRidersLabel: string;
  maxCoachesLabel: string;
  features: readonly string[];
  ctaLabel: string;
  ctaHref: string;
  highlighted?: boolean;
};

export const FALLBACK_PLAN_PRICES: Record<
  string,
  { monthlyPriceIdr: number; regularMonthlyPriceIdr: number | null }
> = {
  trial: { monthlyPriceIdr: 0, regularMonthlyPriceIdr: null },
  komunitas: { monthlyPriceIdr: 99_000, regularMonthlyPriceIdr: 149_000 },
  akademi: { monthlyPriceIdr: 249_000, regularMonthlyPriceIdr: 349_000 },
};

export const PUBLIC_PRICING_PLANS: readonly PublicPlanInfo[] = [
  {
    code: "trial",
    name: "Trial 30 Hari",
    badge: "Mulai di sini",
    description: "Coba seluruh fitur manajemen akademi tanpa biaya dan tanpa batas awal.",
    monthlyPriceIdr: 0,
    regularMonthlyPriceIdr: null,
    maxRidersLabel: "Tanpa batas Rider",
    maxCoachesLabel: "Tanpa batas coach",
    features: [
      "Pendaftaran online & Free Trial",
      "Jadwal kelas, absensi HP, & rekap coach",
      "Kurikulum fleksibel & rapor progres PDF",
    ],
    ctaLabel: "Mulai Gratis 30 Hari",
    ctaHref: "/register",
  },
  {
    code: "komunitas",
    name: "Komunitas",
    badge: "Harga Perintis",
    description: "Pas untuk komunitas pushbike yang sedang merapikan latihan & iuran rutin.",
    monthlyPriceIdr: 99_000,
    regularMonthlyPriceIdr: 149_000,
    maxRidersLabel: "Maks. 50 Rider aktif",
    maxCoachesLabel: "Maks. 5 coach",
    features: [
      "Harga flat per komunitas (bukan per anak)",
      "Tagihan iuran & pengingat WhatsApp",
      "Akses pantau progres real-time orang tua",
    ],
    ctaLabel: "Coba Gratis Dulu",
    ctaHref: "/register",
    highlighted: true,
  },
  {
    code: "akademi",
    name: "Akademi",
    badge: "Skala Besar",
    description: "Untuk akademi berkembang dengan banyak kelas, coach, dan ratusan Rider.",
    monthlyPriceIdr: 249_000,
    regularMonthlyPriceIdr: 349_000,
    maxRidersLabel: "Maks. 200 Rider aktif",
    maxCoachesLabel: "Maks. 20 coach",
    features: [
      "Harga flat per komunitas (bukan per anak)",
      "Semua fitur pendaftaran, lomba, & pengumuman",
      "Prioritas pendampingan tim RacePushbike",
    ],
    ctaLabel: "Coba Gratis Dulu",
    ctaHref: "/register",
  },
];

export function formatIdr(amount: number): string {
  return `Rp ${new Intl.NumberFormat("id-ID").format(amount)}`;
}
