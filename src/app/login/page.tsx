import type { Metadata } from "next";
import { Logo } from "@/components/ui";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return (
    <main className="grid min-h-dvh place-items-center px-5">
      <div className="w-full max-w-sm">
        <Logo />
        <div className="mt-6 rounded-xl bg-white p-6 shadow-[0_1px_2px_rgba(46,16,101,0.06),0_8px_24px_-12px_rgba(46,16,101,0.18)] ring-1 ring-line">
          <h1 className="font-display text-2xl text-ink-violet">Admin sign in</h1>
          <p className="mt-1 text-sm text-muted">For the Zwyp team only.</p>
          <SignInForm />
        </div>
      </div>
    </main>
  );
}
