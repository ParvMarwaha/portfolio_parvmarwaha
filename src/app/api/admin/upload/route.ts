import { MAX_UPLOAD_BYTES, processImage, safeName, UploadError } from "@/lib/admin/images";
import { withUser } from "@/lib/auth/guard";
import { getAdminStore } from "@/lib/store";

export const POST = withUser(async (request) => {
  const file = (await request.formData()).get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file received" }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "That image is too large." }, { status: 413 });
  try {
    const data = await processImage(Buffer.from(await file.arrayBuffer()));
    const ref = await getAdminStore().stageUpload(data);
    return Response.json({
      src: `/uploads/${safeName(file.name)}`,
      ref,
      dataUrl: `data:image/webp;base64,${data.toString("base64")}`,
    });
  } catch (error) {
    if (error instanceof UploadError) return Response.json({ error: error.message }, { status: 400 });
    throw error;
  }
});
