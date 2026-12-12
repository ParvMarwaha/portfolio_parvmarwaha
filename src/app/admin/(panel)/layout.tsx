import { redirect } from "next/navigation";
import { AdminProvider } from "@/components/admin/AdminProvider";
import { AdminTheme } from "@/components/admin/AdminTheme";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmProvider } from "@/components/admin/kit";
import { getUser } from "@/lib/auth/session";

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  return (
    <AdminTheme>
      <AdminProvider email={user.email} userName={user.name}>
        <ConfirmProvider>
          <AdminShell>{children}</AdminShell>
        </ConfirmProvider>
      </AdminProvider>
    </AdminTheme>
  );
}
