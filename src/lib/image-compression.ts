// Browser-only (Canvas/Image APIs) — only ever called from a "use client" component.

function renameToJpg(originalName: string): string {
  const base = originalName.replace(/\.[^./\\]+$/, "");
  return `${base || "photo"}.jpg`;
}

function loadImage(objectUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not load the selected image."));
    img.src = objectUrl;
  });
}

function encode(canvas: HTMLCanvasElement, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, "image/jpeg", quality));
}

/**
 * Re-encodes an image as JPEG, repeatedly lowering quality and then
 * dimensions, until it fits under `maxBytes`. Always returns a JPEG file —
 * simplest reliable way to hit a hard size target across JPG/PNG/WEBP
 * input, and photos rarely need PNG's lossless/transparency behavior.
 * Gives up after a bounded number of attempts rather than looping forever.
 */
export async function compressImageUnder(file: File, maxBytes: number): Promise<File> {
  if (file.size <= maxBytes) return file;

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await loadImage(objectUrl);
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    if (!ctx) return file; // No canvas support — fall back to the original; server-side validation still applies.

    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;
    let quality = 0.9;

    for (let attempt = 0; attempt < 14; attempt++) {
      canvas.width = width;
      canvas.height = height;
      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);

      const blob = await encode(canvas, quality);
      if (!blob) break;

      if (blob.size <= maxBytes) {
        return new File([blob], renameToJpg(file.name), { type: "image/jpeg" });
      }

      if (quality > 0.4) {
        quality -= 0.1;
      } else {
        width = Math.round(width * 0.85);
        height = Math.round(height * 0.85);
        quality = 0.7;
      }
    }

    // Couldn't hit the target after the attempt budget — return the smallest
    // version produced; server-side validation is the final safety net.
    const finalBlob = await encode(canvas, quality);
    return finalBlob ? new File([finalBlob], renameToJpg(file.name), { type: "image/jpeg" }) : file;
  } catch {
    return file;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
