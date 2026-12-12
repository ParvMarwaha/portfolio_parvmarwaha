/** Shrinks large photos in the browser, then sends them to be processed. */
const TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const SEND_LIMIT = 4 * 1024 * 1024;

export type Uploaded = { src: string; ref: string; dataUrl: string };

export class SessionEndedError extends Error {}

async function shrink(file: File): Promise<File> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, 2600 / Math.max(bitmap.width, bitmap.height));
  if (scale === 1 && file.size <= SEND_LIMIT) return file;
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/webp", 0.9));
  if (!blob || blob.size > SEND_LIMIT) throw new Error("That image is too large. Please choose a smaller one.");
  return new File([blob], file.name, { type: blob.type });
}

export async function sendImage(file: Blob, name: string): Promise<Uploaded> {
  const body = new FormData();
  body.append("file", file, name);
  const response = await fetch("/api/admin/upload", { method: "POST", body });
  if (response.status === 401) throw new SessionEndedError("Please log in again.");
  const json = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(json.error ?? "The upload failed. Please try again.");
  return json as Uploaded;
}

export async function uploadImage(file: File): Promise<Uploaded> {
  if (!TYPES.includes(file.type)) throw new Error("Please choose a JPG, PNG, WebP or AVIF image.");
  if (file.size > 25 * 1024 * 1024) throw new Error("That image is over 25 MB. Please choose a smaller one.");
  return sendImage(await shrink(file), file.name);
}
