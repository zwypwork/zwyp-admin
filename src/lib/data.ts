import "server-only";
import { cache } from "react";
import { Timestamp, type DocumentData } from "firebase-admin/firestore";
import categories from "@/data/categories.json";
import { adminAuth, db } from "./firebase-admin";

/* Shapes follow zwyp-website/firebase/SCHEMA.md. Reads are tolerant of missing
   fields so one odd document never breaks the dashboard. */

export type Place = { cityName?: string; areaName?: string | null; stateName?: string } | null;

export type Member = {
  uid: string;
  hasProfile: boolean;
  hasAccount: boolean;
  displayName: string;
  photoUrl: string | null;
  bio: string | null;
  location: Place;
  wants: { categoryIds: string[]; keywords: string[] };
  onboarded: boolean;
  email: string | null;
  providers: string[];
  disabled: boolean;
  emailVerified: boolean;
  createdAt: Date | null;
  lastSignIn: Date | null;
};

export type Listing = {
  id: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  categoryId: string;
  condition: string;
  photos: string[];
  type: string;
  wantInReturn: string | null;
  price: number | null;
  location: Place;
  status: string;
  dealId: string | null;
  /** Marked reserved although no accepted or completed deal holds it, so it's wrongly off Browse. */
  stuck: boolean;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type Deal = {
  id: string;
  kind: string;
  status: string;
  listing: { id?: string; title?: string; photo?: string; price?: number | null };
  offered: { id?: string; title?: string; photo?: string } | null;
  ownerId: string;
  requesterId: string;
  people: Record<string, { displayName?: string; photoUrl?: string | null }>;
  listingIds: string[];
  /** The item the owner asked for instead, when they countered. */
  counterListingId: string | null;
  note: string | null;
  price: number | null;
  doneBy: string[];
  cancelledBy: string | null;
  lastMessage: { text?: string; senderId?: string; at?: Date | null } | null;
  expiresAt: Date | null;
  createdAt: Date | null;
  updatedAt: Date | null;
};

export type Rating = {
  id: string;
  dealId: string;
  raterId: string;
  rateeId: string;
  raterName: string;
  stars: number;
  review: string | null;
  createdAt: Date | null;
};

export type Report = {
  id: string;
  reporterId: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  reason: string;
  details: string | null;
  status: string;
  createdAt: Date | null;
};

export type Message = { id: string; senderId: string; text: string; createdAt: Date | null };

const CATEGORY_NAMES = new Map(categories.categories.map((c) => [c.id, c.label]));
export const categoryName = (id: string) => CATEGORY_NAMES.get(id) ?? id;

function date(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  if (value instanceof Date) return value;
  if (typeof value === "string" || typeof value === "number") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  return null;
}

const str = (value: unknown, fallback = "") => (typeof value === "string" ? value : fallback);
const strOrNull = (value: unknown) => (typeof value === "string" && value.length > 0 ? value : null);
const num = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? value : null);
const list = (value: unknown) => (Array.isArray(value) ? value.filter((v): v is string => typeof v === "string") : []);

function toListing(id: string, d: DocumentData): Listing {
  return {
    id,
    ownerId: str(d.ownerId),
    ownerName: str(d.owner?.displayName, "Unknown"),
    title: str(d.title, "Untitled"),
    description: str(d.description),
    categoryId: str(d.categoryId),
    condition: str(d.condition),
    photos: list(d.photos),
    type: str(d.type),
    wantInReturn: strOrNull(d.wantInReturn),
    price: num(d.price),
    location: d.location ?? null,
    status: str(d.status, "unknown"),
    dealId: strOrNull(d.dealId),
    stuck: false,
    createdAt: date(d.createdAt),
    updatedAt: date(d.updatedAt),
  };
}

/** Deal states that should keep an item off Browse. Same rule as the website. */
export const HOLDS_ITEMS = ["accepted", "completed"];

function toDeal(id: string, d: DocumentData): Deal {
  return {
    id,
    kind: str(d.kind),
    status: str(d.status, "unknown"),
    listing: d.listing ?? {},
    offered: d.offered ?? null,
    ownerId: str(d.ownerId),
    requesterId: str(d.requesterId),
    people: d.people ?? {},
    listingIds: list(d.listingIds),
    counterListingId: strOrNull(d.counter?.listing?.id),
    note: strOrNull(d.note),
    price: num(d.price),
    doneBy: list(d.doneBy),
    cancelledBy: strOrNull(d.cancelledBy),
    lastMessage: d.lastMessage ? { text: str(d.lastMessage.text), senderId: str(d.lastMessage.senderId), at: date(d.lastMessage.at) } : null,
    expiresAt: date(d.expiresAt),
    createdAt: date(d.createdAt),
    updatedAt: date(d.updatedAt),
  };
}

async function allAuthUsers() {
  const users = [];
  let pageToken: string | undefined;
  do {
    const page = await adminAuth().listUsers(1000, pageToken);
    users.push(...page.users);
    pageToken = page.pageToken;
  } while (pageToken);
  return users;
}

/** Reads every collection the dashboard shows. */
async function fetchAll() {
  const firestore = db();
  const [profiles, accounts, listings, deals, ratings, reports, authUsers] = await Promise.all([
    firestore.collection("users").get(),
    firestore.collectionGroup("private").get(),
    firestore.collection("listings").get(),
    firestore.collection("deals").get(),
    firestore.collection("ratings").get(),
    firestore.collection("reports").get(),
    allAuthUsers(),
  ]);

  const accountByUid = new Map(
    accounts.docs.filter((doc) => doc.id === "account").map((doc) => [doc.ref.parent.parent?.id ?? "", doc.data()]),
  );
  const authByUid = new Map(authUsers.map((user) => [user.uid, user]));
  const profileByUid = new Map(profiles.docs.map((doc) => [doc.id, doc.data()]));

  const uids = new Set([...authByUid.keys(), ...profileByUid.keys()]);
  const members: Member[] = [...uids].map((uid) => {
    const p = profileByUid.get(uid);
    const a = authByUid.get(uid);
    const account = accountByUid.get(uid);
    return {
      uid,
      hasProfile: Boolean(p),
      hasAccount: Boolean(a),
      displayName: str(p?.displayName) || a?.displayName || a?.email?.split("@")[0] || "No name",
      photoUrl: strOrNull(p?.photoUrl) ?? a?.photoURL ?? null,
      bio: strOrNull(p?.bio),
      location: p?.location ?? null,
      wants: { categoryIds: list(p?.wants?.categoryIds), keywords: list(p?.wants?.keywords) },
      onboarded: Boolean(p?.onboarding?.completed),
      email: a?.email ?? strOrNull(account?.email),
      providers: a ? a.providerData.map((x) => x.providerId) : list(account?.providers),
      disabled: a?.disabled ?? false,
      emailVerified: a?.emailVerified ?? false,
      createdAt: date(p?.createdAt) ?? (a ? date(a.metadata.creationTime) : null),
      lastSignIn: a ? date(a.metadata.lastRefreshTime ?? a.metadata.lastSignInTime) : null,
    };
  });

  const byNewest = <T extends { createdAt: Date | null }>(a: T, b: T) =>
    (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0);

  const allDeals = deals.docs.map((doc) => toDeal(doc.id, doc.data()));
  const dealStatus = new Map(allDeals.map((d) => [d.id, d.status]));
  const allListings = listings.docs.map((doc) => {
    const listing = toListing(doc.id, doc.data());
    const holder = listing.dealId ? dealStatus.get(listing.dealId) : undefined;
    listing.stuck = listing.status === "reserved" && !(holder && HOLDS_ITEMS.includes(holder));
    return listing;
  });

  return {
    members: members.sort(byNewest),
    listings: allListings.sort(byNewest),
    deals: allDeals.sort(byNewest),
    ratings: ratings.docs
      .map((doc): Rating => {
        const d = doc.data();
        return {
          id: doc.id,
          dealId: str(d.dealId),
          raterId: str(d.raterId),
          rateeId: str(d.rateeId),
          raterName: str(d.raterName, "Unknown"),
          stars: num(d.stars) ?? 0,
          review: strOrNull(d.review),
          createdAt: date(d.createdAt),
        };
      })
      .sort(byNewest),
    reports: reports.docs
      .map((doc): Report => {
        const d = doc.data();
        return {
          id: doc.id,
          reporterId: str(d.reporterId),
          targetType: str(d.targetType),
          targetId: str(d.targetId),
          targetLabel: str(d.targetLabel),
          reason: str(d.reason),
          details: strOrNull(d.details),
          status: str(d.status, "open"),
          createdAt: date(d.createdAt),
        };
      })
      .sort(byNewest),
    fetchedAt: new Date(),
  };
}

export type AllData = Awaited<ReturnType<typeof fetchAll>>;

/**
 * How long one read of everything is reused across requests. Admin actions
 * clear it, and the Refresh button reads again on demand.
 */
const FRESH_FOR_MS = 60_000;
let snapshot: { at: number; data: Promise<AllData> } | null = null;

/** Drops the shared snapshot so the next page view reads fresh data. */
export function invalidateData() {
  snapshot = null;
}

/**
 * Everything the dashboard shows. One read is shared by every page and every
 * request for a minute, and requests that arrive together wait on the same read.
 */
export const loadAll = cache(async (): Promise<AllData> => {
  if (!snapshot || Date.now() - snapshot.at > FRESH_FOR_MS) {
    const data = fetchAll();
    const entry = { at: Date.now(), data };
    snapshot = entry;
    data.catch(() => {
      if (snapshot === entry) snapshot = null;
    });
  }
  return snapshot.data;
});

export async function loadMessages(dealId: string): Promise<Message[]> {
  const snap = await db().collection("deals").doc(dealId).collection("messages").orderBy("createdAt", "asc").get();
  return snap.docs.map((doc) => {
    const d = doc.data();
    return { id: doc.id, senderId: str(d.senderId), text: str(d.text), createdAt: date(d.createdAt) };
  });
}

/** Counts of a member's private sub-collections, for their detail page. */
export async function loadMemberExtras(uid: string) {
  const user = db().collection("users").doc(uid);
  const [notifications, unread, blocks] = await Promise.all([
    user.collection("notifications").count().get(),
    user.collection("notifications").where("read", "==", false).count().get(),
    user.collection("blocks").count().get(),
  ]);
  return {
    notifications: notifications.data().count,
    unread: unread.data().count,
    blocks: blocks.data().count,
  };
}

export const OPEN_DEAL = ["pending", "countered", "accepted"];

export type LogEntry = { id: string; action: string; targetType: string; targetId: string; targetLabel: string | null; detail: string | null; by: string; at: Date | null };

/** The newest admin changes, from the audit log. */
export async function loadActivity(max = 500): Promise<LogEntry[]> {
  const snap = await db().collection("adminLog").orderBy("at", "desc").limit(max).get();
  return snap.docs.map((doc) => {
    const d = doc.data();
    return {
      id: doc.id,
      action: str(d.action),
      targetType: str(d.targetType),
      targetId: str(d.targetId),
      targetLabel: strOrNull(d.targetLabel),
      detail: strOrNull(d.detail),
      by: str(d.by, "admin"),
      at: date(d.at),
    };
  });
}
