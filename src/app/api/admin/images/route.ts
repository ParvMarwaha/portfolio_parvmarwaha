import { withUser } from "@/lib/auth/guard";
import { getAdminStore } from "@/lib/store";

export const dynamic = "force-dynamic";

export const GET = withUser(async () => Response.json({ images: await getAdminStore().images() }));
