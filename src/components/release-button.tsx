"use client";

import { useTransition } from "react";

/** Runs a release action, with a confirm step because it changes live data. */
export function ReleaseButton({ action, label, confirmText }: { action: () => Promise<void>; label: string; confirmText: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (window.confirm(confirmText)) start(() => action());
      }}
      className="inline-flex h-9 items-center rounded-lg bg-violet px-3.5 text-sm font-semibold whitespace-nowrap text-white transition-colors hover:bg-ink-violet disabled:opacity-60"
    >
      {pending ? "Releasing…" : label}
    </button>
  );
}
