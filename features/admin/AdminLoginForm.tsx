"use client";

import { useActionState } from "react";
import { signInAdmin } from "@/app/admin/actions";

const inputClassName = "mt-2 block min-h-12 w-full rounded-sm border border-border px-3 text-base";

export default function AdminLoginForm() {
  const [error, formAction, pending] = useActionState(signInAdmin, null);

  return (
    <form action={formAction} aria-busy={pending} className="mt-8 space-y-5">
      <label className="block text-sm font-medium">
        이메일
        <input name="email" type="email" autoComplete="username" required className={inputClassName} />
      </label>
      <label className="block text-sm font-medium">
        비밀번호
        <input name="password" type="password" autoComplete="current-password" required className={inputClassName} />
      </label>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="min-h-12 w-full rounded-sm bg-accent px-4 text-sm font-semibold text-white hover:bg-accent/90 disabled:opacity-60"
      >
        {pending ? "로그인 중…" : "로그인"}
      </button>
    </form>
  );
}
