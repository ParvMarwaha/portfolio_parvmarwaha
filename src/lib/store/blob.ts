import { createHash } from "node:crypto";

/** Same hash git uses, so local and GitHub versions behave identically. */
export function gitBlobSha(data: Buffer | string): string {
  const buffer = Buffer.from(data);
  return createHash("sha1").update(`blob ${buffer.length}\0`).update(buffer).digest("hex");
}
