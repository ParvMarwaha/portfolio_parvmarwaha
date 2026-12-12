import "server-only";
import { cookies } from "next/headers";
import { devUser, SESSION_COOKIE, SESSION_SECONDS, signSession, verifySession, type SessionUser } from "./token";
import { findUser } from "./users";

export async function getUser(): Promise<SessionUser | null> {
  const dev = devUser();
  if (dev) return dev;
  const user = await verifySession((await cookies()).get(SESSION_COOKIE)?.value);
  // Removing someone from ADMIN_USERS also ends their open sessions.
  return user && findUser(user.email) ? user : null;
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
