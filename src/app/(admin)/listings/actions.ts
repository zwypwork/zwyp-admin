"use server";

import { FieldValue } from "firebase-admin/firestore";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { HOLDS_ITEMS } from "@/lib/data";
import { db } from "@/lib/firebase-admin";

/**
 * Puts a reserved item back on Browse when no live deal holds it. Re-checks
 * inside a transaction, so an item a deal still holds is never released.
 */
async function releaseOne(id: string) {
  const firestore = db();
  return firestore.runTransaction(async (tx) => {
    const ref = firestore.collection("listings").doc(id);
    const listing = await tx.get(ref);
    if (!listing.exists || listing.get("status") !== "reserved") return false;
    const dealId = listing.get("dealId");
    if (typeof dealId === "string" && dealId) {
      const deal = await tx.get(firestore.collection("deals").doc(dealId));
      if (deal.exists && HOLDS_ITEMS.includes(deal.get("status"))) return false;
    }
    tx.update(ref, { status: "active", dealId: null, updatedAt: FieldValue.serverTimestamp() });
    return true;
  });
}

export async function releaseListing(id: string) {
  await requireAdmin();
  await releaseOne(id);
  revalidatePath("/", "layout");
}

export async function releaseAllStuck(ids: string[]) {
  await requireAdmin();
  for (const id of ids.slice(0, 200)) await releaseOne(id);
  revalidatePath("/", "layout");
}
