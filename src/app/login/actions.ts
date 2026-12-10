"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { credentialsMatch } from "@/lib/auth";
import { createSessionToken, SESSION_COOKIE, SESSION_HOURS } from "@/lib/session";

export type SignInState = { error: string | null };

/**
 * Wrong attempts per address. After MAX_TRIES in the window, sign-in is
 * refused until it passes. Kept in memory, so each server instance counts on
 * its own; the delay below slows guessing everywhere.
 */
const MAX_TRIES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const failures = new Map<string, { count: number; since: number }>();

function lockedFor(ip: string, now: number) {
  const entry = failures.get(ip);
  if (!entry || now - entry.since > WINDOW_MS) return 0;
  return entry.count >= MAX_TRIES ? Math.ceil((entry.since + WINDOW_MS - now) / 60000) : 0;
}

export async function signIn(_state: SignInState, form: FormData): Promise<SignInState> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const now = Date.now();

  const minutes = lockedFor(ip, now);
  if (minutes > 0) {
    return { error: `Too many wrong tries. Try again in ${minutes} minute${minutes === 1 ? "" : "s"}.` };
  }

  if (!credentialsMatch(email, password)) {
    const entry = failures.get(ip);
    failures.set(ip, entry && now - entry.since <= WINDOW_MS ? { count: entry.count + 1, since: entry.since } : { count: 1, since: now });
    if (failures.size > 5000) failures.clear();
    // Slow down guessing.
    await new Promise((resolve) => setTimeout(resolve, 1200));
    return { error: "That email and password don't match the admin account." };
  }
  failures.delete(ip);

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
