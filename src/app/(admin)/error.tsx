"use client";

import { useEffect } from "react";

/** A page failed to load, usually Firestore or the key. Offers a retry instead of a blank screen. */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto flex max-w-md flex-col items-start gap-3 rounded-xl bg-white p-6 ring-1 ring-line">
      <h1 className="font-display text-xl text-ink-violet">This page didn&apos;t load</h1>
      <p className="text-sm text-muted">
        Reading data from Firebase failed. If it keeps happening, check FIREBASE_SERVICE_ACCOUNT in the Vercel settings.
        {error.digest && <span className="mt-1 block text-xs">Reference: {error.digest}</span>}
      </p>
      <button type="button" onClick={reset} className="inline-flex h-9 items-center rounded-lg bg-violet px-3.5 text-sm font-semibold text-white hover:bg-ink-violet">
        Try again
      </button>
    </div>
  );
}
