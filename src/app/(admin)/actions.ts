"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import * as moderation from "@/lib/moderation";

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

/** Every admin action: checks the session, runs, clears the cache, reports back. */
async function run(work: () => Promise<string | void>): Promise<ActionResult> {
  await requireAdmin();
  try {
    const message = await work();
    return { ok: true, message: message ?? undefined };
  } catch (error) {
    console.error("Admin action failed", error);
    return { ok: false, error: error instanceof Error ? error.message : "That didn't work. Try again." };
  } finally {
    moderation.invalidateData();
    revalidatePath("/", "layout");
  }
}

export async function refreshData() {
  return run(async () => "Data refreshed.");
}

export async function releaseListing(id: string) {
  return run(async () => ((await moderation.releaseListing(id)) ? "Back on Browse." : "Nothing to release: a live deal holds it."));
}

export async function releaseAllStuck(ids: string[]) {
  return run(async () => {
    let released = 0;
    for (const id of ids.slice(0, 200)) if (await moderation.releaseListing(id)) released += 1;
    return `${released} item${released === 1 ? "" : "s"} back on Browse.`;
  });
}

export async function removeListing(id: string, reason: string) {
  return run(() => moderation.removeListing(id, reason.slice(0, 300)).then(() => "Listing removed."));
}

export async function restoreListing(id: string) {
  return run(() => moderation.restoreListing(id).then(() => "Restored as paused. The owner can put it live."));
}

export async function closeHangingOffers() {
  return run(async () => {
    let closed = 0;
    for (const id of await moderation.findHangingOffers()) {
      if (await moderation.closeOffer(id, "An item in this offer is no longer listed, so it was closed.")) {
        await moderation.logAction("deal.close", { type: "deal", id }, "Item no longer listed");
        closed += 1;
      }
    }
    return `${closed} offer${closed === 1 ? "" : "s"} closed.`;
  });
}

export async function setReportStatus(id: string, status: "open" | "resolved" | "dismissed") {
  return run(() => moderation.setReportStatus(id, status));
}

export async function setUserDisabled(uid: string, disabled: boolean) {
  return run(() => moderation.setUserDisabled(uid, disabled).then(() => (disabled ? "Sign-in blocked." : "Sign-in allowed.")));
}
