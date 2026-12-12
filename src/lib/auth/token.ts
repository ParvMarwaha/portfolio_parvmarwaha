/** Signed session tokens. Kept free of Node-only code so the proxy can use it. */
import { jwtVerify, SignJWT } from "jose";

export const SESSION_COOKIE = "cms_session";
export const SESSION_SECONDS = 60 * 60 * 8;

export type SessionUser = {
  email: string;
  name: string;
  /** Which password the session was opened with. */
  version?: string;
  /** Signed in with a temporary password; only the password screen is open. */
  mustChange?: boolean;
};

/**
 * Skips the login on a developer's own machine when DEV_SKIP_LOGIN=1.
 * Never applies to a production build, on Vercel, or when publishing to GitHub.
 */
export function devUser(): SessionUser | null {
  const { DEV_SKIP_LOGIN, NODE_ENV, VERCEL, GITHUB_TOKEN } = process.env;
  if (DEV_SKIP_LOGIN !== "1" || NODE_ENV !== "development" || VERCEL || GITHUB_TOKEN) return null;
  return { email: "dev@localhost", name: "Local dev" };
}

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters");
  return new TextEncoder().encode(secret);
}

export function signSession(user: SessionUser) {
  return new SignJWT({ email: user.email, name: user.name, version: user.version })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_SECONDS}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<SessionUser | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (typeof payload.email !== "string" || typeof payload.name !== "string") return null;
    const version = typeof payload.version === "string" ? payload.version : undefined;
    return { email: payload.email, name: payload.name, version };
  } catch {
    return null;
  }
}
