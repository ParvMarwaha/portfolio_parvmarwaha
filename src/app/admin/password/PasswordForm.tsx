"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { inputClass, primaryClass } from "@/components/admin/ui";
import { logout } from "../actions";
import { savePassword, type PasswordFormState } from "./actions";

export function PasswordForm({ first, email }: { first: boolean; email: string }) {
  const [state, action, pending] = useActionState<PasswordFormState, FormData>(savePassword, {});
  const [visible, setVisible] = useState(false);
  const type = visible ? "text" : "password";
  return (
    <div className="w-full max-w-md rounded-[2rem] bg-white p-8 shadow-xl sm:p-10">
      <h1 className="text-3xl font-medium tracking-tight">{first ? "Choose your password" : "Change password"}</h1>
      <p className="mt-1 text-sm text-black/55">
        {first ? "The password you were sent is temporary. Set one only you know to continue." : "Other devices will be logged out."}
      </p>
      <form action={action} className="mt-5 space-y-4">
        {/* Lets password managers know which account this is. */}
        <input type="email" name="username" autoComplete="username" value={email} readOnly hidden />
        <label className="block text-sm font-medium">
          {first ? "Temporary password" : "Current password"}
          <input className={inputClass} type={type} name="current" autoComplete="current-password" required />
        </label>
        <label className="block text-sm font-medium">
          New password
          <input className={inputClass} type={type} name="next" autoComplete="new-password" minLength={10} required />
          <span className="mt-1 block text-xs font-normal text-black/50">At least 10 characters. A few unrelated words work well.</span>
        </label>
        <label className="block text-sm font-medium">
          New password again
          <input className={inputClass} type={type} name="again" autoComplete="new-password" required />
        </label>
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-black" checked={visible} onChange={(e) => setVisible(e.target.checked)} /> Show passwords
        </label>
        {state.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
        <button disabled={pending} className={`${primaryClass} w-full !py-3`}>{pending ? "Saving…" : "Save password"}</button>
      </form>
      <div className="mt-4 text-center text-sm text-black/55">
        {first ? (
          <form action={logout}><button className="underline">Log out</button></form>
        ) : (
          <Link href="/admin" className="underline">Back without changing</Link>
        )}
      </div>
    </div>
  );
}
