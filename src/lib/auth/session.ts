import "server-only";
import { cookies } from "next/headers";
import { getAdminStore } from "@/lib/store";
import { passwordState, setPassword, type PasswordState } from "./passwords";
import { devUser, SESSION_COOKIE, SESSION_SECONDS, signSession, verifySession, type SessionUser } from "./token";
import { findUser, type AdminUser } from "./users";

// Checked on every request, so kept briefly. A change elsewhere takes effect within a minute.
const recent = new Map<string, { state: PasswordState | null; until: number }>();

async function currentState(user: AdminUser) {
  const id = `${user.email}:${user.hash}`;
  const cached = recent.get(id);
  if (cached && cached.until > Date.now()) return cached.state;
  const state = await passwordState(user, getAdminStore().passwords);
  recent.set(id, { state, until: Date.now() + 60_000 });
  return state;
}

export async function getUser(): Promise<SessionUser | null> {
  const dev = devUser();
  if (dev) return dev;
  const session = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  // Removing someone from ADMIN_USERS also ends their open sessions.
  const user = session && findUser(session.email);
  if (!session || !user) return null;
  let state = await currentState(user);
  if (state?.version !== session.version) {
    // Another server may have saved a new password moments ago, so look again.
    recent.delete(`${user.email}:${user.hash}`);
    state = await currentState(user);
  }
  if (!state || state.version !== session.version) return null;
  return { ...session, mustChange: state.temporary };
}

export async function changePassword(user: AdminUser, password: string) {
  const state = await setPassword(user, password, getAdminStore().passwords);
  recent.set(`${user.email}:${user.hash}`, { state, until: Date.now() + 60_000 });
  await startSession({ email: user.email, name: user.name, version: state.version });
}

export async function startSession(user: SessionUser) {
  (await cookies()).set(SESSION_COOKIE, await signSession(user), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_SECONDS,
  });
}

export async function endSession() {
  (await cookies()).delete(SESSION_COOKIE);
}
