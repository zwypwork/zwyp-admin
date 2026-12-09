import "server-only";
import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { isValidSessionToken, SESSION_COOKIE } from "./session";

function digest(value: string) {
  return createHash("sha256").update(value).digest();
}

/** Checks the sign-in form against ADMIN_EMAIL and ADMIN_PASSWORD without leaking timing. */
export function credentialsMatch(email: string, password: string) {
  const expectedEmail = process.env.ADMIN_EMAIL;
  const expectedPassword = process.env.ADMIN_PASSWORD;
  if (!expectedEmail || !expectedPassword) throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD must be set.");
  const emailOk = timingSafeEqual(digest(email.trim().toLowerCase()), digest(expectedEmail.trim().toLowerCase()));
  const passwordOk = timingSafeEqual(digest(password), digest(expectedPassword));
  return emailOk && passwordOk;
}

/** Second check behind the proxy: every admin page calls this before reading data. */
export async function requireAdmin() {
  const store = await cookies();
  if (!(await isValidSessionToken(store.get(SESSION_COOKIE)?.value))) redirect("/login");
}
