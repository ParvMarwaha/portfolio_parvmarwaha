"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createRateLimiter } from "@/lib/auth/rate-limit";
import { changePassword, getUser } from "@/lib/auth/session";
import { checkPassword, findUser } from "@/lib/auth/users";
import { getAdminStore } from "@/lib/store";

const attempts = createRateLimiter(8, 15 * 60 * 1000);

const form = z
  .object({
    current: z.string().min(1, "Enter your current password.").max(200),
    // bcrypt ignores everything after 72 bytes.
    next: z
      .string()
      .min(10, "Use at least 10 characters.")
      .refine((value) => Buffer.byteLength(value) <= 72, "That is too long. Use up to 70 characters."),
    again: z.string(),
  })
  .refine((v) => v.next === v.again, "The two new passwords do not match.")
  .refine((v) => v.next !== v.current, "Choose a password different from the current one.");

export type PasswordFormState = { error?: string };

export async function savePassword(_: PasswordFormState, data: FormData): Promise<PasswordFormState> {
  const session = await getUser();
  const user = session && findUser(session.email);
  if (!user) redirect("/admin/login");

  const parsed = form.safeParse(Object.fromEntries(data));
  if (!parsed.success) return { error: parsed.error.issues[0].message };
  if (!attempts.attempt(user.email)) return { error: "Too many attempts. Please wait 15 minutes and try again." };

  try {
    if (!(await checkPassword(user.email, parsed.data.current, getAdminStore().passwords))) {
      return { error: "Your current password is not right." };
    }
    await changePassword(user, parsed.data.next);
  } catch (error) {
    console.error("[auth] could not save the password", error);
    return { error: "The new password could not be saved. Please try again, or contact your web team." };
  }
  attempts.reset(user.email);
  redirect("/admin?password=changed");
}
