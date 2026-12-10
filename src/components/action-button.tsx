"use client";

import { clsx } from "clsx";
import { useState, useTransition } from "react";
import type { ActionResult } from "@/app/(admin)/actions";

/**
 * Runs a server action after a confirm step (these change live data), then
 * shows what happened next to the button.
 */
export function ActionButton({
  action,
  label,
  confirmText,
  tone = "primary",
  askReason,
}: {
  action: (reason: string) => Promise<ActionResult>;
  label: string;
  confirmText?: string;
  tone?: "primary" | "danger" | "quiet";
  /** Asks for a short note that goes in the audit log. */
  askReason?: string;
}) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);

  function go() {
    let reason = "";
    if (askReason) {
      const answer = window.prompt(askReason);
      if (answer === null) return;
      reason = answer.trim();
    } else if (confirmText && !window.confirm(confirmText)) {
      return;
    }
    setResult(null);
    start(async () => setResult(await action(reason)));
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={pending}
        onClick={go}
        className={clsx(
          "inline-flex h-9 items-center rounded-lg px-3.5 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-60",
          tone === "primary" && "bg-violet text-white hover:bg-ink-violet",
          tone === "danger" && "bg-danger text-white hover:bg-danger/90",
          tone === "quiet" && "bg-white text-ink ring-1 ring-line hover:bg-mist",
        )}
      >
        {pending ? "Working…" : label}
      </button>
      {result && (
        <span role="status" className={clsx("text-sm", result.ok ? "text-success" : "text-danger")}>
          {result.ok ? result.message ?? "Done." : result.error}
        </span>
      )}
    </span>
  );
}
