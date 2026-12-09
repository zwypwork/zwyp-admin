"use client";

import { useActionState } from "react";
import { signIn, type SignInState } from "./actions";

const field =
  "mt-1.5 h-11 w-full rounded-lg border border-line bg-white px-3 text-[15px] outline-none transition-colors focus:border-spark";

export function SignInForm() {
  const [state, action, pending] = useActionState<SignInState, FormData>(signIn, { error: null });

  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <label className="text-sm font-semibold text-ink">
        Email
        <input name="email" type="email" autoComplete="username" required className={field} />
      </label>
      <label className="text-sm font-semibold text-ink">
        Password
        <input name="password" type="password" autoComplete="current-password" required className={field} />
      </label>
      {state.error && (
        <p role="alert" className="rounded-lg bg-danger/8 px-3 py-2 text-sm text-danger">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="mt-1 h-11 rounded-lg bg-violet text-[15px] font-semibold text-white transition-colors hover:bg-ink-violet disabled:opacity-60"
      >
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
