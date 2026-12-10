import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar, Badge, Card, cell, Field, Stat, Table, Thumb } from "@/components/ui";
import { ActionButton } from "@/components/action-button";
import { categoryName, loadAll, loadMemberExtras } from "@/lib/data";
import { setUserDisabled } from "../../actions";
import { formatDate, formatDateTime, LISTING_TYPE, placeName, PROVIDER, rupees } from "@/lib/format";

export const metadata: Metadata = { title: "User" };

export default async function UserPage({ params }: { params: Promise<{ uid: string }> }) {
  const { uid } = await params;
  const { members, listings, deals, ratings, reports } = await loadAll();
  const member = members.find((m) => m.uid === uid);
  if (!member) notFound();

  const extras = member.hasProfile ? await loadMemberExtras(uid) : null;
  const own = listings.filter((l) => l.ownerId === uid);
  const theirDeals = deals.filter((d) => d.ownerId === uid || d.requesterId === uid);
  const received = ratings.filter((r) => r.rateeId === uid);
  const given = ratings.filter((r) => r.raterId === uid);
  const about = reports.filter((r) => r.targetId === uid || own.some((l) => l.id === r.targetId));
  const filed = reports.filter((r) => r.reporterId === uid);
  const average = received.length ? received.reduce((s, r) => s + r.stars, 0) / received.length : null;
  const nameOf = new Map(members.map((m) => [m.uid, m.displayName]));

  return (
    <>
      <Link href="/users" className="text-sm font-semibold text-violet">← All users</Link>
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={member.displayName} src={member.photoUrl} size={64} />
        <div className="min-w-0">
          <h1 className="font-display text-[1.75rem] leading-tight text-ink-violet">{member.displayName}</h1>
          <p className="text-sm text-muted">{member.email ?? "No email"} · {placeName(member.location)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {member.disabled && <Badge value="disabled" label="Sign-in blocked" />}
          {member.onboarded ? <Badge value="completed" label="Setup done" /> : member.hasProfile ? <Badge value="pending" label="Setup skipped" /> : <Badge value="draft" label="No profile" />}
        </div>
      </div>

      {member.hasAccount && (
        <div className="flex flex-wrap items-center gap-3">
          {member.disabled ? (
            <ActionButton
              action={setUserDisabled.bind(null, uid, false)}
              label="Allow sign-in"
              tone="quiet"
              confirmText={`Let ${member.displayName} sign in again?`}
            />
          ) : (
            <ActionButton
              action={setUserDisabled.bind(null, uid, true)}
              label="Block sign-in"
              tone="danger"
              confirmText={`Block ${member.displayName} from signing in? They're signed out within the hour. Their listings stay up; take them down one by one if needed.`}
            />
          )}
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat label="Listings" value={own.length} detail={`${own.filter((l) => l.status === "active").length} live`} />
        <Stat label="Deals" value={theirDeals.length} detail={`${theirDeals.filter((d) => d.status === "completed").length} completed`} />
        <Stat label="Rating" value={average ? average.toFixed(1) : "—"} detail={`${received.length} received, ${given.length} given`} />
        <Stat label="Alerts" value={extras?.notifications ?? 0} detail={`${extras?.unread ?? 0} unread`} />
        <Stat label="Blocked people" value={extras?.blocks ?? 0} />
        <Stat label="Reports" value={about.length} detail={`${filed.length} filed by them`} />
      </div>

      <Card title="Account">
        <dl className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="User ID"><code className="text-xs">{member.uid}</code></Field>
          <Field label="Signs in with">{member.providers.map((p) => PROVIDER[p] ?? p).join(", ") || "—"}</Field>
          <Field label="Email verified">{member.emailVerified ? "Yes" : "No"}</Field>
          <Field label="Joined">{formatDateTime(member.createdAt)}</Field>
          <Field label="Last active">{formatDateTime(member.lastSignIn)}</Field>
          <Field label="Area">{placeName(member.location)}{member.location?.stateName ? `, ${member.location.stateName}` : ""}</Field>
          <Field label="Looking for">
            {[...member.wants.categoryIds.map(categoryName), ...member.wants.keywords].join(", ") || "—"}
          </Field>
          <Field label="Bio">{member.bio ?? "—"}</Field>
        </dl>
      </Card>

      <Card title={`Listings (${own.length})`}>
        <Table head={["Item", "Type", "Price", "Status", "Category", "Listed"]} empty={own.length === 0}>
          {own.map((l) => (
            <tr key={l.id} className="hover:bg-paper">
              <td className={cell}>
                <Link href={`/listings/${l.id}`} className="flex items-center gap-3 font-semibold hover:text-violet">
                  <Thumb src={l.photos[0]} size={36} />
                  <span className="truncate">{l.title}</span>
                </Link>
              </td>
              <td className={`${cell} text-muted`}>{LISTING_TYPE[l.type] ?? l.type}</td>
              <td className={`${cell} tabular-nums`}>{rupees(l.price)}</td>
              <td className={cell}><Badge value={l.status} /></td>
              <td className={`${cell} text-muted`}>{categoryName(l.categoryId)}</td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(l.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card title={`Deals (${theirDeals.length})`}>
        <Table head={["Item", "Kind", "Role", "With", "Status", "Started"]} empty={theirDeals.length === 0}>
          {theirDeals.map((d) => {
            const other = d.ownerId === uid ? d.requesterId : d.ownerId;
            return (
              <tr key={d.id} className="hover:bg-paper">
                <td className={cell}>
                  <Link href={`/deals/${d.id}`} className="flex items-center gap-3 font-semibold hover:text-violet">
                    <Thumb src={d.listing.photo} size={36} />
                    <span className="truncate">{d.listing.title ?? "Listing"}</span>
                  </Link>
                </td>
                <td className={`${cell} capitalize text-muted`}>{d.kind}</td>
                <td className={`${cell} text-muted`}>{d.ownerId === uid ? "Owner" : "Asked"}</td>
                <td className={cell}>
                  <Link href={`/users/${other}`} className="font-semibold hover:text-violet">{nameOf.get(other) ?? d.people[other]?.displayName ?? "Unknown"}</Link>
                </td>
                <td className={cell}><Badge value={d.status} /></td>
                <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(d.createdAt)}</td>
              </tr>
            );
          })}
        </Table>
      </Card>

      {(received.length > 0 || given.length > 0) && (
        <Card title="Ratings">
          <ul className="divide-y divide-line">
            {[...received, ...given].map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-4 py-2.5 text-sm">
                <span className="font-semibold text-marigold">{"★".repeat(r.stars)}<span className="text-line">{"★".repeat(5 - r.stars)}</span></span>
                <span>
                  {r.rateeId === uid ? `From ${nameOf.get(r.raterId) ?? r.raterName}` : `To ${nameOf.get(r.rateeId) ?? "Unknown"}`}
                </span>
                {r.review && <span className="text-muted">“{r.review}”</span>}
                <span className="ml-auto text-xs text-muted">{formatDate(r.createdAt)}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </>
  );
}
