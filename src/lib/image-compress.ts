/**
 * Browser-side image compression: every admin upload is resized to max 1200px
 * wide and re-encoded at quality 0.82 before it leaves the device. WebP is
 * preferred; browsers that cannot encode it (Safari / iOS) fall back to JPEG.
 */
export type CompressedType = "image/webp" | "image/jpeg";

export const EXTENSION_FOR: Record<CompressedType, string> = { "image/webp": "webp", "image/jpeg": "jpg" };

export interface CompressedImage {
  file: File;
  type: CompressedType;
  extension: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

export async function compressImage(
  input: File,
  { maxWidth = 1200, quality = 0.82 }: { maxWidth?: number; quality?: number } = {},
): Promise<CompressedImage> {
  const bitmap = await createImageBitmap(input);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas is not supported");
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  // Some browsers (Safari) cannot encode WebP and silently return PNG instead.
  let blob = await encode(canvas, "image/webp", quality);
  if (blob?.type !== "image/webp") {
    // JPEG has no alpha: paint transparent areas white instead of black.
    const flat = document.createElement("canvas");
    flat.width = width;
    flat.height = height;
    const fctx = flat.getContext("2d");
    if (!fctx) throw new Error("Canvas is not supported");
    fctx.fillStyle = "#FFFFFF";
    fctx.fillRect(0, 0, width, height);
    fctx.drawImage(canvas, 0, 0);
    blob = await encode(flat, "image/jpeg", quality);
  }
  if (!blob || (blob.type !== "image/webp" && blob.type !== "image/jpeg")) throw new Error("Image encoding failed");
  const type = blob.type as CompressedType;
  const extension = EXTENSION_FOR[type];
  const name = input.name.replace(/\.[^.]+$/, "") + "." + extension;
  return {
    file: new File([blob], name, { type }),
    type,
    extension,
    originalBytes: input.size,
    compressedBytes: blob.size,
    width,
    height,
  };
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality));
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}
