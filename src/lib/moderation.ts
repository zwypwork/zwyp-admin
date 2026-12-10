import "server-only";
import { FieldValue, type Transaction } from "firebase-admin/firestore";
import { HOLDS_ITEMS, invalidateData } from "./data";
import { OFFER_OK } from "./issues";
import { adminAuth, db } from "./firebase-admin";

/** Who appears as the sender of alerts the admin team triggers. */
export const ZWYP = "zwyp";

/** Records every admin change. Clients can't read or write this collection (rules deny it). */
export async function logAction(action: string, target: { type: string; id: string; label?: string }, detail?: string) {
  await db().collection("adminLog").add({
    action,
    targetType: target.type,
    targetId: target.id,
    targetLabel: target.label ?? null,
    detail: detail ?? null,
    by: process.env.ADMIN_EMAIL ?? "admin",
    at: FieldValue.serverTimestamp(),
  });
}

async function notify(uid: string, title: string, body: string, link: string) {
  await db()
    .collection("users")
    .doc(uid)
    .collection("notifications")
    .add({ type: "deal_cancelled", title: title.slice(0, 120), body: body.slice(0, 300), link, fromUid: ZWYP, read: false, createdAt: FieldValue.serverTimestamp() })
    .catch((error) => console.warn("Alert not sent", uid, error));
}

const OPEN_OFFER = ["pending", "countered"];

/** Every listing id an offer involves, counter included. */
function offerItems(deal: FirebaseFirestore.DocumentData) {
  const ids = new Set<string>(Array.isArray(deal.listingIds) ? deal.listingIds : []);
  if (deal.listing?.id) ids.add(deal.listing.id);
  if (deal.counter?.listing?.id) ids.add(deal.counter.listing.id);
  return [...ids];
}

/**
 * Closes one open offer because an item in it is no longer listed, and tells
 * both people. Re-checks inside a transaction; returns false if nothing changed.
 */
export async function closeOffer(dealId: string, why: string) {
  const firestore = db();
  const ref = firestore.collection("deals").doc(dealId);
  const closed = await firestore.runTransaction(async (tx) => {
    const deal = await tx.get(ref);
    if (!deal.exists || !OPEN_OFFER.includes(deal.get("status"))) return null;
    tx.update(ref, { status: "cancelled", cancelledBy: ZWYP, updatedAt: FieldValue.serverTimestamp() });
    return deal.data()!;
  });
  if (!closed) return false;
  const title = closed.listing?.title ?? "an item";
  await Promise.all(
    [closed.ownerId, closed.requesterId].filter(Boolean).map((uid: string) =>
      notify(uid, `Offer for ${title} closed`, `${why} Your own items are still listed.`, `/deals/${dealId}`),
    ),
  );
  return true;
}

/** Open offers that involve a listing. */
async function openOffersFor(listingId: string) {
  const snap = await db().collection("deals").where("listingIds", "array-contains", listingId).get();
  return snap.docs.filter((d) => OPEN_OFFER.includes(d.get("status")) && offerItems(d.data()).includes(listingId)).map((d) => d.id);
}

/** Open, unexpired offers where an item is gone, removed or in another deal, so they can never be accepted. */
export async function findHangingOffers() {
  const firestore = db();
  const deals = await firestore.collection("deals").where("status", "in", OPEN_OFFER).get();
  const hanging: string[] = [];
  for (const deal of deals.docs) {
    const items = await Promise.all(offerItems(deal.data()).map((id) => firestore.collection("listings").doc(id).get()));
    const expiresAt = deal.get("expiresAt");
    if (expiresAt && expiresAt.toMillis() <= Date.now()) continue;
    if (items.some((item) => !item.exists || !OFFER_OK.includes(item.get("status")))) hanging.push(deal.id);
  }
  return hanging;
}

/** Puts a reserved item back on Browse when no live deal holds it. */
export async function releaseListing(id: string) {
  const firestore = db();
  const released = await firestore.runTransaction(async (tx: Transaction) => {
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
  if (released) await logAction("listing.release", { type: "listing", id });
  return released;
}

/**
 * Takes a listing down. Reserved and finished items are refused: they belong
 * to a deal, which has to end first. Open offers on it are closed.
 */
export async function removeListing(id: string, reason: string) {
  const firestore = db();
  const ref = firestore.collection("listings").doc(id);
  const title = await firestore.runTransaction(async (tx) => {
    const listing = await tx.get(ref);
    if (!listing.exists) throw new Error("That listing no longer exists.");
    const status = listing.get("status");
    if (status === "removed") return null;
    if (!["active", "paused", "draft"].includes(status)) {
      throw new Error(`It's ${status}. Its deal has to end before it can be removed.`);
    }
    tx.update(ref, { status: "removed", updatedAt: FieldValue.serverTimestamp() });
    return String(listing.get("title") ?? "");
  });
  if (title === null) return;
  for (const dealId of await openOffersFor(id)) {
    await closeOffer(dealId, `${title} was taken down by Zwyp, so this offer was closed.`);
  }
  await logAction("listing.remove", { type: "listing", id, label: title }, reason || undefined);
}

/** Brings back a listing the team removed, as paused so its owner decides when it goes live. */
export async function restoreListing(id: string) {
  const ref = db().collection("listings").doc(id);
  const listing = await ref.get();
  if (!listing.exists || listing.get("status") !== "removed") return;
  await ref.update({ status: "paused", updatedAt: FieldValue.serverTimestamp() });
  await logAction("listing.restore", { type: "listing", id, label: listing.get("title") });
}

export async function setReportStatus(id: string, status: "open" | "resolved" | "dismissed") {
  const ref = db().collection("reports").doc(id);
  const report = await ref.get();
  if (!report.exists) return;
  await ref.update({ status });
  await logAction(`report.${status}`, { type: "report", id, label: report.get("targetLabel") });
}

/**
 * Blocks or allows sign-in. Blocking also ends their sessions, so they're
 * signed out within the hour (Firebase ID tokens last up to an hour).
 */
export async function setUserDisabled(uid: string, disabled: boolean) {
  const auth = adminAuth();
  const user = await auth.updateUser(uid, { disabled });
  if (disabled) await auth.revokeRefreshTokens(uid);
  await logAction(disabled ? "user.disable" : "user.enable", { type: "user", id: uid, label: user.email ?? user.displayName ?? uid });
}

export { invalidateData };
