import "server-only";
import { getUser } from "./session";
import type { SessionUser } from "./token";

/** Every admin API route runs through this: valid session, and same-origin for writes. */
export function withUser(handler: (request: Request, user: SessionUser) => Promise<Response>) {
  return async (request: Request) => {
    const user = await getUser();
    if (!user) return Response.json({ error: "Your session has ended. Please log in again." }, { status: 401 });
    if (user.mustChange) return Response.json({ error: "Set your own password first." }, { status: 403 });
    if (request.method !== "GET") {
      const origin = request.headers.get("origin");
      const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
      if (!origin || new URL(origin).host !== host) {
        return Response.json({ error: "Request blocked" }, { status: 403 });
      }
    }
    try {
      return await handler(request, user);
    } catch (error) {
      console.error("[admin]", error);
      return Response.json({ error: "Something went wrong. Please try again, or contact your developer." }, { status: 500 });
    }
  };
}
