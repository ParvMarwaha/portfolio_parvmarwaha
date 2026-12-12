import { withUser } from "@/lib/auth/guard";
import { getAdminStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export const GET = withUser(async (request) => {
  const id = new URL(request.url).searchParams.get("id") ?? "";
  return Response.json({ state: await getAdminStore().deployStatus(id) });
});
