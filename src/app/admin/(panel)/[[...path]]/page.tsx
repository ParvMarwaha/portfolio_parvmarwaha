import { redirect } from "next/navigation";
import { AdminRouter } from "@/components/admin/AdminRouter";
import { getUser } from "@/lib/auth/session";

export default async function AdminPage() {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  if (user.mustChange) redirect("/admin/password");
  return <AdminRouter />;
}
