const supportedImageTypes = new Set(["image/png", "image/jpeg", "image/webp"]);

export async function compressImage(
  file: File,
  { maxBytes, maxDimension = 1600 }: { maxBytes: number; maxDimension?: number },
): Promise<File> {
  if (!supportedImageTypes.has(file.type)) {
    throw new Error("Gunakan file PNG, JPG, atau WebP.");
  }
  if (file.size > 20 * 1024 * 1024) {
    throw new Error("Ukuran gambar sebelum dikompres tidak boleh lebih dari 20 MB.");
  }
  if (typeof createImageBitmap !== "function") {
    throw new Error("Browser ini belum mendukung kompresi gambar. Coba gunakan browser terbaru.");
  }

  const bitmap = await createImageBitmap(file);
  try {
    const scale = Math.min(1, maxDimension / Math.max(bitmap.width, bitmap.height));
    let width = Math.max(1, Math.round(bitmap.width * scale));
    let height = Math.max(1, Math.round(bitmap.height * scale));
    let qualityIndex = 0;
    let quality = 0.86;

    for (let attempt = 0; attempt < 18; attempt += 1) {
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Gambar belum dapat diproses. Coba lagi.");
      context.drawImage(bitmap, 0, 0, width, height);

      const blob = await canvasToWebp(canvas, quality);
      if (blob.size <= maxBytes) {
        const baseName = file.name.replace(/\.[^.]+$/, "") || "logo";
        return new File([blob], `${baseName}.webp`, {
          type: "image/webp",
          lastModified: Date.now(),
        });
      }

      qualityIndex += 1;
      if (qualityIndex < 4) {
        quality = [0.78, 0.68, 0.58][qualityIndex - 1];
      } else {
        width = Math.max(1, Math.round(width * 0.8));
        height = Math.max(1, Math.round(height * 0.8));
        qualityIndex = 0;
        quality = 0.78;
      }
    }

    throw new Error("Gambar masih terlalu besar setelah dikompres. Pilih gambar lain.");
  } finally {
    bitmap.close();
  }
}

function canvasToWebp(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        reject(new Error("Gambar belum dapat dikompres. Coba lagi."));
      } else if (blob.type !== "image/webp") {
        reject(new Error("Browser ini belum mendukung kompresi WebP. Coba gunakan browser terbaru."));
      } else {
        resolve(blob);
      }
    }, "image/webp", quality);
  });
}
