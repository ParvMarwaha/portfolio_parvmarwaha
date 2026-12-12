/**
 * Passwords that clients set themselves.
 *
 * ADMIN_USERS holds a temporary password for each person. Their own password is
 * kept in one small file (in the repo when live), with the hash encrypted using
 * SESSION_SECRET. Issuing a new temporary password replaces theirs.
 */
import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes, randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";
import { z } from "zod";
import type { AdminUser } from "./users";

export type PrivateFile = {
  read(): Promise<{ text: string; version: string } | null>;
  /** Must fail if the file is no longer at `version` (null: must not exist yet). */
  write(text: string, version: string | null): Promise<void>;
};

export type PasswordState = {
  hash: string;
  /** Still the password that was issued, so it has to be changed. */
  temporary: boolean;
  /** Changes with the password; sessions carry it. */
  version: string;
};

const fileSchema = z.object({ users: z.record(z.string(), z.object({ basedOn: z.string(), data: z.string() })) });
type Stored = z.infer<typeof fileSchema>;

const digest = (text: string) => createHash("sha256").update(text).digest("hex");
const userId = (email: string) => digest(email.trim().toLowerCase());

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return Buffer.from(hkdfSync("sha256", secret, "", "cms-passwords", 32));
}

function encrypt(value: unknown, context: string) {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv).setAAD(Buffer.from(context));
  const body = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

function decrypt(data: string, context: string): unknown {
  const raw = Buffer.from(data, "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12)).setAAD(Buffer.from(context));
  decipher.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8"));
}

async function load(file: PrivateFile): Promise<{ stored: Stored; version: string | null }> {
  const current = await file.read();
  if (!current) return { stored: { users: {} }, version: null };
  // A damaged file throws, so nobody gets in with an old temporary password.
  return { stored: fileSchema.parse(JSON.parse(current.text)), version: current.version };
}

/** Which password is valid for this person now. Null means none: they need a new temporary one. */
export async function passwordState(user: AdminUser, file: PrivateFile): Promise<PasswordState | null> {
  const issued = digest(user.hash);
  const id = userId(user.email);
  const record = (await load(file)).stored.users[id];
  if (!record || record.basedOn !== issued) return { hash: user.hash, temporary: true, version: issued.slice(0, 16) };
  try {
    const own = z.object({ hash: z.string(), version: z.string() }).parse(decrypt(record.data, id + issued));
    return { ...own, temporary: false };
  } catch {
    // SESSION_SECRET changed. Do not fall back to the temporary password they replaced.
    return null;
  }
}

export async function setPassword(user: AdminUser, password: string, file: PrivateFile): Promise<PasswordState> {
  const own = { hash: await bcrypt.hash(password, 12), version: randomUUID() };
  const issued = digest(user.hash);
  const id = userId(user.email);
  for (let attempt = 1; ; attempt++) {
    const { stored, version } = await load(file);
    stored.users[id] = { basedOn: issued, data: encrypt(own, id + issued) };
    try {
      await file.write(JSON.stringify(stored, null, 2) + "\n", version);
      return { ...own, temporary: false };
    } catch (error) {
      // Someone else saved at the same moment: read again and retry once.
      if (attempt >= 2) throw error;
    }
  }
}
