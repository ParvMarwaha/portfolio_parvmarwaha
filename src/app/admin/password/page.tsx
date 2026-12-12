import Link from "next/link";
import { redirect } from "next/navigation";
import { AdminTheme } from "@/components/admin/AdminTheme";
import { getUser } from "@/lib/auth/session";
import { findUser } from "@/lib/auth/users";
import { PasswordForm } from "./PasswordForm";

export default async function PasswordPage() {
  const user = await getUser();
  if (!user) redirect("/admin/login");
  return (
    <AdminTheme>
      <main className="flex min-h-screen items-center justify-center p-6">
        {findUser(user.email) ? (
          <PasswordForm first={!!user.mustChange} email={user.email} />
        ) : (
          <p className="max-w-sm rounded-3xl bg-white p-8 text-sm">
            There is no password to change while the login is skipped on this computer. <Link className="underline" href="/admin">Back</Link>
          </p>
        )}
      </main>
    </AdminTheme>
  );
}
