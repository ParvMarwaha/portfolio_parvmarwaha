import { withUser } from "@/lib/auth/guard";
import { getAdminStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export const GET = withUser(async () => {
  const store = getAdminStore();
  const snapshot = await store.snapshot();
  return Response.json({ mode: store.mode, files: snapshot.files }, { headers: { "Cache-Control": "no-store" } });
});
