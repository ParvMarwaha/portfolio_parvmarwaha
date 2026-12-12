import { redirect } from "next/navigation";
import { AdminRouter } from "@/components/admin/AdminRouter";
import { getUser } from "@/lib/auth/session";

export default async function AdminPage() {
  if (!(await getUser())) redirect("/admin/login");
  return <AdminRouter />;
}
