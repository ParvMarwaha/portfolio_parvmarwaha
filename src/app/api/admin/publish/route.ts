import { prepareCommit } from "@/lib/admin/publish";
import { withUser } from "@/lib/auth/guard";
import { getAdminStore } from "@/lib/store";
import { ConflictError, MissingUploadError } from "@/lib/store/types";

export const POST = withUser(async (request, user) => {
  const prepared = prepareCommit(await request.json().catch(() => null), user.name);
  if ("problems" in prepared) {
    return Response.json({ error: "Some content needs fixing first.", problems: prepared.problems }, { status: 400 });
  }
  try {
    const { id } = await getAdminStore().commit(prepared.commit);
    return Response.json({ id });
  } catch (error) {
    if (error instanceof ConflictError) return Response.json({ error: error.message, conflicts: error.paths }, { status: 409 });
    if (error instanceof MissingUploadError) return Response.json({ error: error.message, missingUpload: true }, { status: 422 });
    throw error;
  }
});
