"use client";

import { Eye, EyeOff } from "lucide-react";
import { useActionState, useState } from "react";
import { inputClass, primaryClass } from "@/components/admin/ui";
import { login, type LoginState } from "./actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(login, {});
  const [visible, setVisible] = useState(false);
  return (
    <div className="grid w-full max-w-4xl overflow-hidden rounded-[2rem] bg-white shadow-xl md:grid-cols-2">
      <form action={action} className="space-y-4 p-8 sm:p-10">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">Welcome back</h1>
          <p className="mt-1 text-sm text-black/55">Log in to manage your website.</p>
        </div>
        <label className="block text-sm font-medium">
          Email
          <input className={inputClass} type="email" name="email" autoComplete="username" required defaultValue={state.email} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <span className="relative block">
            <input className={`${inputClass} pr-11`} type={visible ? "text" : "password"} name="password" autoComplete="current-password" required />
            <button type="button" className="absolute right-3 top-1/2 mt-[3px] -translate-y-1/2 text-black/45" aria-label={visible ? "Hide password" : "Show password"} onClick={() => setVisible(!visible)}>
              {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </span>
        </label>
        {state.error && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-800">{state.error}</p>}
        <button disabled={pending} className={`${primaryClass} w-full !py-3`}>{pending ? "Checking…" : "Log in"}</button>
        <p className="text-xs text-black/45">Forgot your password? Ask your web team for a new one.</p>
      </form>
      <div className="hero-sky hidden flex-col justify-end p-10 md:flex">
        <p className="text-2xl font-medium leading-snug tracking-tight">Change your words and pictures. Preview. Publish.</p>
        <p className="mt-2 text-sm text-black/60">No code needed.</p>
      </div>
    </div>
  );
}
