"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { credentialsMatch } from "@/lib/auth";
import { createSessionToken, SESSION_COOKIE, SESSION_HOURS } from "@/lib/session";

export type SignInState = { error: string | null };

export async function signIn(_state: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");

  if (!credentialsMatch(email, password)) {
    // Slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return { error: "That email and password don't match the admin account." };
  }

  const store = await cookies();
  store.set(SESSION_COOKIE, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 60 * 60,
  });
  redirect("/");
}

export async function signOut() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/login");
}
