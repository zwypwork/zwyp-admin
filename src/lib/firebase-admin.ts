import "server-only";
import { cert, getApps, initializeApp, type App } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";

/**
 * Firebase Admin, signed in with the service account in FIREBASE_SERVICE_ACCOUNT
 * (the key file's JSON, raw or base64). Runs on the server only and is never
 * sent to the browser.
 */
function app(): App {
  const existing = getApps()[0];
  if (existing) return existing;
  // Local testing against the Firebase emulators needs no key.
  if (process.env.FIRESTORE_EMULATOR_HOST) return initializeApp({ projectId: process.env.FIREBASE_EMULATOR_PROJECT ?? "demo-zwyp" });
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error("FIREBASE_SERVICE_ACCOUNT is not set.");
  const json = raw.trim().startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
  const account = JSON.parse(json);
  return initializeApp({ credential: cert(account), projectId: account.project_id });
}

export const db = () => getFirestore(app());
export const adminAuth = () => getAuth(app());
