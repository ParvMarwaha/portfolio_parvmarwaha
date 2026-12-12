/** Admin users live in the ADMIN_USERS env var: base64 of a JSON array. */
import bcrypt from "bcryptjs";
import { z } from "zod";
import { passwordState, type PrivateFile } from "./passwords";

const usersSchema = z.array(z.object({ email: z.email(), name: z.string().min(1), hash: z.string().startsWith("$2") }));
export type AdminUser = z.infer<typeof usersSchema>[number];

export function decodeUsers(value: string | undefined): AdminUser[] {
  if (!value) return [];
  try {
    return usersSchema.parse(JSON.parse(Buffer.from(value, "base64").toString("utf8")));
  } catch {
    console.error("[auth] ADMIN_USERS is not valid. Generate it with `npm run add-user`.");
    return [];
  }
}

export const encodeUsers = (users: AdminUser[]) => Buffer.from(JSON.stringify(users)).toString("base64");

export function findUser(email: string) {
  return decodeUsers(process.env.ADMIN_USERS).find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
}

// Compared against when the email is unknown, so timing does not reveal which emails exist.
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", 12);

export async function checkPassword(email: string, password: string, file: PrivateFile) {
  const user = findUser(email);
  const state = user ? await passwordState(user, file) : null;
  const matches = await bcrypt.compare(password, state?.hash ?? DUMMY_HASH);
  return user && state && matches ? { user, state } : null;
}
