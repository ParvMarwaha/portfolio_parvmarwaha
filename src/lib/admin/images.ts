import { randomBytes } from "node:crypto";
import sharp from "sharp";

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
const ALLOWED = ["jpeg", "png", "webp", "avif", "heif"];

export class UploadError extends Error {}

export function safeName(original: string) {
  const base = original
    .replace(/\.[^.]*$/, "")
    .normalize("NFKD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/, "");
  return `${base || "image"}-${randomBytes(4).toString("hex")}.webp`;
}

/** Checks the real file type (not the name), then rotates, shrinks and re-encodes it. */
export async function processImage(input: Buffer): Promise<Buffer> {
  if (input.length > MAX_UPLOAD_BYTES) throw new UploadError("That image is too large.");
  try {
    const image = sharp(input, { limitInputPixels: 50_000_000 });
    const { format } = await image.metadata();
    if (!format || !ALLOWED.includes(format)) throw new UploadError("Please use a JPG, PNG, WebP or AVIF image.");
    // Re-encoding also strips camera metadata such as GPS location.
    return await image.rotate().resize(2400, 2400, { fit: "inside", withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
  } catch (error) {
    if (error instanceof UploadError) throw error;
    throw new UploadError("That file could not be read as an image.");
  }
}
