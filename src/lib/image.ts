import imageCompression from "browser-image-compression";

/** Compress a picked image to ≤1MB (docs §6) and return a renderable URL.
 *  Local adapter → data URL; the Supabase adapter will upload the Blob instead. */
export async function compressImage(file: File): Promise<{ blob: Blob; dataUrl: string }> {
  const blob = await imageCompression(file, {
    maxSizeMB: 1,
    maxWidthOrHeight: 1600,
    useWebWorker: true,
  });
  const dataUrl = await imageCompression.getDataUrlFromFile(blob);
  return { blob, dataUrl };
}
