"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createRateLimiter } from "@/lib/auth/rate-limit";
import { startSession } from "@/lib/auth/session";
import { checkPassword } from "@/lib/auth/users";
import { getAdminStore } from "@/lib/store";

const WINDOW = 15 * 60 * 1000;
const perAccount = createRateLimiter(5, WINDOW);
const perAddress = createRateLimiter(20, WINDOW);
const credentials = z.object({ email: z.email().max(200), password: z.string().min(1).max(200) });

export type LoginState = { error?: string; email?: string };

export async function login(_: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get("email") ?? "");
  const parsed = credentials.safeParse({ email, password: form.get("password") });
  if (!parsed.success) return { error: "Enter your email and password.", email };

  const address = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const account = `${address}:${parsed.data.email.toLowerCase()}`;
  const addressAllowed = perAddress.attempt(address);
  if (!perAccount.attempt(account) || !addressAllowed) {
    return { error: "Too many attempts. Please wait 15 minutes and try again.", email };
  }

  let found;
  try {
    found = await checkPassword(parsed.data.email, parsed.data.password, getAdminStore().passwords);
  } catch (error) {
    console.error("[auth] could not check the password", error);
    return { error: "Logging in is not working right now. Please contact your web team.", email };
  }
  if (!found) {
    await new Promise((resolve) => setTimeout(resolve, 800));
    return { error: "That email and password do not match.", email };
  }
  perAccount.reset(account);
  const { user, state } = found;
  await startSession({ email: user.email, name: user.name, version: state.version });
  redirect(state.temporary ? "/admin/password" : "/admin");
}
