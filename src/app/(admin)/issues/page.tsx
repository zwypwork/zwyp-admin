import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, Thumb } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { ago } from "@/lib/format";
import { findIssues, IDLE_DAYS, issueCount } from "@/lib/issues";
import { closeHangingOffers, releaseAllStuck } from "../actions";

export const metadata: Metadata = { title: "Issues" };

const PREVIEW = 8;

export default async function IssuesPage() {
  const data = await loadAll();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const issues = findIssues(data, now);
  const total = issueCount(issues);

  return (
    <>
      <header>
        <h1 className="font-display text-[1.75rem] leading-tight text-ink-violet">Issues</h1>
        <p className="mt-1 text-sm text-muted">
          {total === 0 ? "Nothing needs a look right now." : "Problems found in the data. Fixes re-check each item before changing it."}
        </p>
      </header>

      <Issue
        title="Items stuck as reserved"
        why="Their deal ended (cancelled, declined or deleted) but the item never went back on Browse, so nobody can see it."
        count={issues.stuck.length}
        fix={
          <ActionButton
            action={releaseAllStuck.bind(null, issues.stuck.map((l) => l.id))}
            label="Put all back on Browse"
            confirmText="Put these items back on Browse? Items a live deal still holds are skipped."
          />
        }
      >
        {issues.stuck.slice(0, PREVIEW).map((l) => (
          <Row key={l.id} href={`/listings/${l.id}`} photo={l.photos[0]} title={l.title} meta={`${l.ownerName} · updated ${ago(l.updatedAt, now)}`} />
        ))}
      </Issue>

      <Issue
        title="Offers that can't go through"
        why="Open offers where one of the items was deleted, taken down or went to another deal. Accepting would fail, so both people are waiting on nothing. Paused items don't count; their offers wait until the owner resumes."
        count={issues.hangingOffers.length}
        fix={
          <ActionButton
            action={closeHangingOffers}
            label="Close them and tell both people"
            confirmText="Close these offers? Both people get an alert, and their own items stay listed."
          />
        }
      >
        {issues.hangingOffers.slice(0, PREVIEW).map((d) => (
          <Row key={d.id} href={`/deals/${d.id}`} photo={d.listing.photo} title={d.listing.title ?? "Listing"} meta={`${d.kind} · ${d.status} · started ${ago(d.createdAt, now)}`} />
        ))}
      </Issue>

      <Issue
        title="Live listings from blocked people"
        why="Their sign-in is blocked but these are still on Browse. Open each to take it down if needed."
        count={issues.blockedSellers.length}
      >
        {issues.blockedSellers.slice(0, PREVIEW).map((l) => (
          <Row key={l.id} href={`/listings/${l.id}`} photo={l.photos[0]} title={l.title} meta={l.ownerName} />
        ))}
      </Issue>

      <Issue
        title="Live listings whose owner account is gone"
        why="The owner's sign-in account was deleted, so nobody can answer offers on these."
        count={issues.ownerGone.length}
      >
        {issues.ownerGone.slice(0, PREVIEW).map((l) => (
          <Row key={l.id} href={`/listings/${l.id}`} photo={l.photos[0]} title={l.title} meta={l.ownerName} />
        ))}
      </Issue>

      <Issue
        title={`Accepted deals quiet for ${IDLE_DAYS}+ days`}
        why="The items are reserved and off Browse while nothing happens. Either person can mark it done or cancel it from the deal page."
        count={issues.idleDeals.length}
      >
        {issues.idleDeals.slice(0, PREVIEW).map((d) => (
          <Row key={d.id} href={`/deals/${d.id}`} photo={d.listing.photo} title={d.listing.title ?? "Listing"} meta={`last change ${ago(d.updatedAt, now)}`} />
        ))}
      </Issue>

      <Issue title="Open reports" why="Members flagged these and nobody has resolved them yet." count={issues.openReports.length} fix={<Link href="/reports" className="text-sm font-semibold text-violet">Review reports</Link>}>
        {issues.openReports.slice(0, PREVIEW).map((r) => (
          <Row key={r.id} href={r.targetType === "user" ? `/users/${r.targetId}` : `/listings/${r.targetId}`} title={r.targetLabel || r.targetId} meta={`${r.reason.replace(/_/g, " ")} · ${ago(r.createdAt, now)}`} />
        ))}
      </Issue>
    </>
  );
}

function Issue({ title, why, count, fix, children }: { title: string; why: string; count: number; fix?: ReactNode; children: ReactNode }) {
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3 px-4 py-3.5">
        <div className="min-w-0 max-w-[70ch]">
          <h2 className="flex items-center gap-2 text-[15px] font-semibold text-ink">
            {title}
            {count > 0 ? <Badge value="open" label={String(count)} /> : <Badge value="completed" label="None" />}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{why}</p>
        </div>
        {count > 0 && fix}
      </div>
      {count > 0 && (
        <ul className="divide-y divide-line border-t border-line">
          {children}
          {count > PREVIEW && <li className="px-4 py-2 text-sm text-muted">and {count - PREVIEW} more</li>}
        </ul>
      )}
    </Card>
  );
}

function Row({ href, photo, title, meta }: { href: string; photo?: string | null; title: string; meta: string }) {
  return (
    <li>
      <Link href={href} className="flex items-center gap-3 px-4 py-2 hover:bg-paper">
        {photo !== undefined && <Thumb src={photo} size={32} />}
        <span className="min-w-0 truncate text-sm font-semibold text-ink">{title}</span>
        <span className="ml-auto shrink-0 text-xs capitalize text-muted">{meta}</span>
      </Link>
    </li>
  );
}
