import { redirect } from "next/navigation";
import { PreviewSite } from "@/components/admin/PreviewSite";
import { projectId } from "@/lib/admin/project-id";
import { getUser } from "@/lib/auth/session";

export default async function PreviewPage({ searchParams }: { searchParams: Promise<{ path?: string; embed?: string }> }) {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  if (user.mustChange) redirect("/admin/password");
  const { path, embed } = await searchParams;
  return <PreviewSite projectName={projectId()} email={user.email} initialPath={path?.startsWith("/") ? path : "/"} embed={embed === "1"} />;
}
