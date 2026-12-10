import Link from "next/link";
import { findIssues } from "@/lib/issues";
import { Badge, Card, Stat, Thumb, UserLink } from "@/components/ui";
import { categoryName, loadAll, OPEN_DEAL } from "@/lib/data";
import { ago, count, rupees } from "@/lib/format";

const DAY = 24 * 60 * 60 * 1000;

function tally<T>(items: T[], key: (item: T) => string) {
  const map = new Map<string, number>();
  for (const item of items) map.set(key(item), (map.get(key(item)) ?? 0) + 1);
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

/** Bars for the last 30 days, oldest first. */
function perDay(dates: (Date | null)[], now: number) {
  const days = Array.from({ length: 30 }, () => 0);
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  for (const value of dates) {
    if (!value) continue;
    const index = 29 - Math.floor((today.getTime() + DAY - 1 - value.getTime()) / DAY);
    if (index >= 0 && index < 30) days[index] += 1;
  }
  return days;
}

export default async function OverviewPage() {
  const data = await loadAll();
  const { members, listings, deals, ratings, reports } = data;
  // Server component, rendered once per request.
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const week = now - 7 * DAY;

  const profiles = members.filter((m) => m.hasProfile);
  const onboarded = members.filter((m) => m.onboarded).length;
  const newMembers = members.filter((m) => (m.createdAt?.getTime() ?? 0) > week).length;
  const active = listings.filter((l) => l.status === "active");
  const openDeals = deals.filter((d) => OPEN_DEAL.includes(d.status)).length;
  const completed = deals.filter((d) => d.status === "completed");
  const average = ratings.length ? ratings.reduce((sum, r) => sum + r.stars, 0) / ratings.length : null;
  const openReports = reports.filter((r) => r.status === "open").length;
  const issues = findIssues(data, now);
  const problems = [
    [issues.stuck.length, "item stuck as reserved", "items stuck as reserved"],
    [issues.hangingOffers.length, "offer that can't go through", "offers that can't go through"],
    [issues.blockedSellers.length + issues.ownerGone.length, "listing with no reachable owner", "listings with no reachable owner"],
    [issues.idleDeals.length, "quiet accepted deal", "quiet accepted deals"],
  ]
    .filter(([n]) => (n as number) > 0)
    .map(([n, one, many]) => [n as number, n === 1 ? (one as string) : (many as string)]) as [number, string][];
  const soldValue = completed.filter((d) => d.kind === "buy").reduce((sum, d) => sum + (d.price ?? 0), 0);

  const listingStatus = tally(listings, (l) => l.status);
  const dealStatus = tally(deals, (d) => d.status);
  const cities = tally(members.filter((m) => m.location?.cityName), (m) => m.location!.cityName!).slice(0, 6);
  const topCategories = tally(listings, (l) => l.categoryId).slice(0, 6);
  const providers = tally(members.flatMap((m) => m.providers.map((p) => ({ p }))), (x) => x.p);

  const signups = perDay(members.map((m) => m.createdAt), now);
  const newListings = perDay(listings.map((l) => l.createdAt), now);
  const nameOf = new Map(members.map((m) => [m.uid, m]));

  return (
    <>
      <header>
        <h1 className="font-display text-[1.75rem] leading-tight text-ink-violet">Overview</h1>
        <p className="mt-1 text-sm text-muted">Everything on Zwyp right now, read live from the database.</p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
        <Stat label="Users" value={count(members.length)} detail={`${newMembers} new this week`} href="/users" />
        <Stat label="Finished setup" value={count(onboarded)} detail={`${profiles.length - onboarded} skipped`} href="/users?setup=no" />
        <Stat label="Listings" value={count(listings.length)} detail={`${active.length} live now`} href="/listings" />
        <Stat label="Live listings" value={count(active.length)} href="/listings?status=active" />
        <Stat label="Deals" value={count(deals.length)} detail={`${openDeals} open`} href="/deals" />
        <Stat label="Completed" value={count(completed.length)} detail={soldValue ? `${rupees(soldValue)} in sales` : undefined} href="/deals?status=completed" />
        <Stat label="Ratings" value={count(ratings.length)} detail={average ? `${average.toFixed(1)} average` : undefined} href="/ratings" />
        <Stat label="Open reports" value={count(openReports)} href="/reports" />
      </div>

      {problems.length > 0 && (
        <Link href="/issues" className="flex items-center justify-between gap-3 rounded-xl bg-marigold/12 px-4 py-3 text-sm ring-1 ring-marigold/30 hover:bg-marigold/20">
          <span>
            <span className="font-semibold">Needs a look: </span>
            <span className="text-ink/80">{problems.map(([n, label]) => `${n} ${label}`).join(", ")}.</span>
          </span>
          <span className="font-semibold text-violet">Review</span>
        </Link>
      )}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Sign-ups, last 30 days" action={<span className="text-xs text-muted">{signups.reduce((a, b) => a + b, 0)} total</span>}>
          <Bars values={signups} />
        </Card>
        <Card title="New listings, last 30 days" action={<span className="text-xs text-muted">{newListings.reduce((a, b) => a + b, 0)} total</span>}>
          <Bars values={newListings} />
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Listings by status">
          <Breakdown rows={listingStatus} total={listings.length} badge link={(v) => `/listings?status=${v}`} />
        </Card>
        <Card title="Deals by status">
          <Breakdown rows={dealStatus} total={deals.length} badge link={(v) => `/deals?status=${v}`} />
        </Card>
        <Card title="Top categories">
          <Breakdown rows={topCategories.map(([id, n]) => [categoryName(id), n])} total={listings.length} />
        </Card>
        <Card title="Members by city">
          <Breakdown rows={cities} total={members.length} />
          {providers.length > 0 && (
            <p className="border-t border-line px-4 py-2.5 text-xs text-muted">
              Sign-in: {providers.map(([p, n]) => `${p === "password" ? "Email" : p.replace(".com", "")} ${n}`).join(", ")}
            </p>
          )}
        </Card>
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="Newest users" action={<Link href="/users" className="text-sm font-semibold text-violet">All users</Link>}>
          <ul className="divide-y divide-line">
            {members.slice(0, 6).map((m) => (
              <li key={m.uid} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
                <UserLink uid={m.uid} name={m.displayName} photo={m.photoUrl} />
                <span className="shrink-0 text-xs text-muted">{ago(m.createdAt, now)}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Newest listings" action={<Link href="/listings" className="text-sm font-semibold text-violet">All listings</Link>}>
          <ul className="divide-y divide-line">
            {listings.slice(0, 6).map((l) => (
              <li key={l.id}>
                <Link href={`/listings/${l.id}`} className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-paper">
                  <Thumb src={l.photos[0]} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{l.title}</span>
                    <span className="block truncate text-xs text-muted">{l.ownerName}</span>
                  </span>
                  <Badge value={l.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Latest deals" action={<Link href="/deals" className="text-sm font-semibold text-violet">All deals</Link>}>
          <ul className="divide-y divide-line">
            {deals.slice(0, 6).map((d) => (
              <li key={d.id}>
                <Link href={`/deals/${d.id}`} className="flex items-center gap-3 px-4 py-2 text-sm hover:bg-paper">
                  <Thumb src={d.listing.photo} size={34} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{d.listing.title ?? "Listing"}</span>
                    <span className="block truncate text-xs text-muted">
                      {d.kind === "buy" ? "Buy" : "Swap"} by {nameOf.get(d.requesterId)?.displayName ?? d.people[d.requesterId]?.displayName ?? "Unknown"}
                    </span>
                  </span>
                  <Badge value={d.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}

function Bars({ values }: { values: number[] }) {
  const max = Math.max(1, ...values);
  return (
    <div className="px-4 pt-4 pb-3">
      <div className="flex h-28 items-end gap-[3px]">
        {values.map((value, index) => (
          <div key={index} className="group relative flex h-full flex-1 items-end">
            <div
              className="w-full rounded-t-[3px] bg-spark/80 transition-colors group-hover:bg-violet"
              style={{ height: value ? `${Math.max(6, (value / max) * 100)}%` : "2px", opacity: value ? 1 : 0.25 }}
            />
            <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 rounded bg-ink px-1.5 py-0.5 text-[11px] text-white opacity-0 group-hover:opacity-100">
              {value}
            </span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted">
        <span>30 days ago</span>
        <span>Today</span>
      </div>
    </div>
  );
}

function Breakdown({ rows, total, badge, link }: { rows: [string, number][]; total: number; badge?: boolean; link?: (value: string) => string }) {
  if (rows.length === 0) return <p className="px-4 py-6 text-center text-sm text-muted">Nothing yet.</p>;
  return (
    <ul className="flex flex-col gap-2.5 px-4 py-3.5">
      {rows.map(([label, n]) => {
        const content = (
          <>
            <span className="flex items-center justify-between gap-2 text-sm">
              {badge ? <Badge value={label} /> : <span className="truncate">{label}</span>}
              <span className="tabular-nums font-semibold">{n}</span>
            </span>
            <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-mist">
              <span className="block h-full rounded-full bg-spark" style={{ width: `${(n / Math.max(1, total)) * 100}%` }} />
            </span>
          </>
        );
        return <li key={label}>{link ? <Link href={link(label)} className="block hover:opacity-80">{content}</Link> : content}</li>;
      })}
    </ul>
  );
}
