// Downscales a photo in the browser so phone camera shots fit under the
// Vercel request body limit (4.5 MB).
export const MAX_SOURCE_BYTES = 30 * 1024 * 1024;
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;

const PASSTHROUGH_TYPES = ["image/jpeg", "image/png", "image/webp"];
const PASSTHROUGH_BYTES = 1.5 * 1024 * 1024;

export async function prepareImage(file: File): Promise<File> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    // Rejects for corrupt files and formats the browser cannot read (e.g. HEIC).
    await img.decode();

    if (PASSTHROUGH_TYPES.includes(file.type) && file.size <= PASSTHROUGH_BYTES) {
      return file;
    }

    for (const maxSide of [2000, 1600, 1200]) {
      const scale = Math.min(1, maxSide / Math.max(img.naturalWidth, img.naturalHeight));
      const canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
      const ctx = canvas.getContext("2d");
      if (!ctx) throw new Error("canvas unavailable");
      // JPEG has no alpha channel; keep transparent areas white.
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      const blob = await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", 0.85),
      );
      if (blob && blob.size <= MAX_UPLOAD_BYTES) {
        return new File([blob], "ilac.jpg", { type: "image/jpeg" });
      }
    }
    throw new Error("image too large");
  } finally {
    URL.revokeObjectURL(url);
  }
}
