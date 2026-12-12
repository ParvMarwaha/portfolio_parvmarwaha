import { withUser } from "@/lib/auth/guard";
import { getAdminStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export const GET = withUser(async (request) => {
  const id = new URL(request.url).searchParams.get("id");
  const store = getAdminStore();
  return Response.json(id ? { files: await store.before(id) } : { records: await store.history() });
});
