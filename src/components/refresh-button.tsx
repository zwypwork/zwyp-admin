"use client";

import { useTransition } from "react";
import { refreshData } from "@/app/(admin)/actions";

/** Reads everything again now instead of waiting for the one-minute cache. */
export function RefreshButton({ fetchedAt }: { fetchedAt: string }) {
  const [pending, start] = useTransition();
  const time = new Date(fetchedAt).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "Asia/Kolkata" });
  return (
    <button
      type="button"
      onClick={() => start(async () => void (await refreshData()))}
      disabled={pending}
      className="flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-xs text-muted hover:bg-mist hover:text-ink disabled:opacity-60"
      title="Data is reused for up to a minute. Click to read it again now."
    >
      <span>{pending ? "Refreshing…" : `Data from ${time}`}</span>
      <span className="font-semibold text-violet">{pending ? "" : "Refresh"}</span>
    </button>
  );
}
