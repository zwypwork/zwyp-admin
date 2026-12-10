import type { AllData, Deal, Listing } from "./data";

const DAY = 24 * 60 * 60 * 1000;

/** Item states an open offer can wait on. Paused items keep their offers until resumed. */
export const OFFER_OK = ["active", "paused"];
export const IDLE_DAYS = 14;

/** Things in the data that need a look, worked out from one snapshot. */
export function findIssues({ listings, deals, members, reports }: AllData, now = Date.now()) {
  const listingById = new Map(listings.map((l) => [l.id, l]));
  const memberById = new Map(members.map((m) => [m.uid, m]));

  const items = (d: Deal) => [...new Set([d.listing.id, ...d.listingIds, d.counterListingId].filter((id): id is string => Boolean(id)))];
  const openOffer = (d: Deal) => (d.status === "pending" || d.status === "countered") && (!d.expiresAt || d.expiresAt.getTime() > now);

  return {
    stuck: listings.filter((l) => l.stuck),
    hangingOffers: deals.filter((d) => openOffer(d) && items(d).some((id) => !OFFER_OK.includes(listingById.get(id)?.status ?? "gone"))),
    idleDeals: deals.filter((d) => d.status === "accepted" && (d.updatedAt?.getTime() ?? 0) < now - IDLE_DAYS * DAY),
    blockedSellers: listings.filter((l) => l.status === "active" && memberById.get(l.ownerId)?.disabled),
    ownerGone: listings.filter((l) => l.status === "active" && !memberById.get(l.ownerId)?.hasAccount),
    openReports: reports.filter((r) => r.status === "open"),
  };
}

export type Issues = ReturnType<typeof findIssues>;

export function issueCount(issues: Issues) {
  return Object.values(issues).reduce((sum, list) => sum + list.length, 0);
}

export type { Listing };
