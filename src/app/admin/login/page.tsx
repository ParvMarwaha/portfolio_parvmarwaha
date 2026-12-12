import { redirect } from "next/navigation";
import { AdminTheme } from "@/components/admin/AdminTheme";
import { getUser } from "@/lib/auth/session";
import { LoginForm } from "./LoginForm";

export default async function LoginPage() {
  if (await getUser()) redirect("/admin");
  return (
    <AdminTheme>
      <main className="flex min-h-screen items-center justify-center p-6">
        <LoginForm />
      </main>
    </AdminTheme>
  );
}
