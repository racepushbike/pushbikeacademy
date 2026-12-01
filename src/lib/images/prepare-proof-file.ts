import { compressImage } from "@/lib/images/compress-image";

export const MAX_PROOF_IMAGE_BYTES = 300 * 1024; // 300 KB (WebP)
export const MAX_PROOF_PDF_BYTES = 500 * 1024; // 500 KB (PDF)

const SUPPORTED_IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);

/**
 * Menyiapkan file bukti transaksi/transfer agar hemat Supabase Storage:
 * - Gambar (PNG/JPG/WebP) otomatis dikompres ke WebP maksimal 300 KB.
 * - PDF dibatasi maksimal 500 KB.
 */
export async function prepareProofFile(file: File): Promise<{
  file: File;
  ext: string;
  contentType: string;
}> {
  if (file.type === "application/pdf") {
    if (file.size > MAX_PROOF_PDF_BYTES) {
      throw new Error("Ukuran file PDF maksimal 500 KB.");
    }
    return {
      file,
      ext: "pdf",
      contentType: "application/pdf",
    };
  }

  if (SUPPORTED_IMAGE_TYPES.has(file.type)) {
    const compressed = await compressImage(file, {
      maxBytes: MAX_PROOF_IMAGE_BYTES,
      maxDimension: 1200,
    });
    return {
      file: compressed,
      ext: "webp",
      contentType: "image/webp",
    };
  }

  throw new Error("Format bukti tidak didukung. Gunakan foto JPG, PNG, WebP, atau file PDF.");
}
