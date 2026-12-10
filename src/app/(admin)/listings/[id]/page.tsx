import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, cell, Field, Table, Thumb, UserLink } from "@/components/ui";
import { categoryName, loadAll } from "@/lib/data";
import { ActionButton } from "@/components/action-button";
import { releaseListing, removeListing, restoreListing } from "../../actions";
import { CONDITION, formatDate, formatDateTime, LISTING_TYPE, placeName, rupees } from "@/lib/format";

export const metadata: Metadata = { title: "Listing" };

export default async function ListingPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { listings, deals, members, reports } = await loadAll();
  const listing = listings.find((l) => l.id === id);
  if (!listing) notFound();

  const owner = members.find((m) => m.uid === listing.ownerId);
  const holder = listing.dealId ? deals.find((d) => d.id === listing.dealId) : undefined;
  const related = deals.filter((d) => d.listingIds.includes(id) || d.listing.id === id || d.offered?.id === id);
  const reported = reports.filter((r) => r.targetId === id);
  const nameOf = new Map(members.map((m) => [m.uid, m.displayName]));

  return (
    <>
      <Link href="/listings" className="text-sm font-semibold text-violet">← All listings</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[1.75rem] leading-tight text-ink-violet">{listing.title}</h1>
        {listing.stuck ? <Badge value="removed" label="Stuck reserved" /> : <Badge value={listing.status} />}
        <a href={`https://zwyp.in/listings/${listing.id}`} target="_blank" rel="noreferrer" className="ml-auto text-sm font-semibold text-violet">
          Open on zwyp.in ↗
        </a>
      </div>

      {listing.stuck && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-marigold/12 px-4 py-3 ring-1 ring-marigold/30">
          <p className="text-sm">
            <span className="font-semibold">Stuck as reserved.</span>{" "}
            <span className="text-muted">
              {holder ? `Its deal is ${holder.status}, so nothing holds it any more.` : "The deal that reserved it no longer exists."} It&apos;s hidden from Browse.
            </span>
          </p>
          <ActionButton
            action={releaseListing.bind(null, listing.id)}
            label="Put back on Browse"
            confirmText="Put this item back on Browse for everyone?"
          />
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3">
        {["active", "paused", "draft"].includes(listing.status) && (
          <ActionButton
            action={removeListing.bind(null, listing.id)}
            label="Take down listing"
            tone="danger"
            askReason="Take this listing down for everyone? Open offers on it are closed and both people are told. Add a note for the log (optional):"
          />
        )}
        {listing.status === "removed" && (
          <ActionButton
            action={restoreListing.bind(null, listing.id)}
            label="Restore as paused"
            tone="quiet"
            confirmText="Bring this listing back as paused? Its owner decides when it goes live."
          />
        )}
        {["reserved", "swapped", "sold"].includes(listing.status) && !listing.stuck && (
          <p className="text-sm text-muted">It belongs to a deal, so it can&apos;t be taken down until that deal ends.</p>
        )}
      </div>

      {listing.photos.length > 0 && (
        <div className="flex gap-3 overflow-x-auto pb-1">
          {listing.photos.map((photo) => (
            <a key={photo} href={photo} target="_blank" rel="noreferrer" className="shrink-0">
              <img src={photo} alt="" className="h-48 w-48 rounded-xl object-cover ring-1 ring-line" />
            </a>
          ))}
        </div>
      )}

      <Card title="Details">
        <dl className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Owner"><UserLink uid={listing.ownerId} name={owner?.displayName ?? listing.ownerName} photo={owner?.photoUrl} /></Field>
          <Field label="Type">{LISTING_TYPE[listing.type] ?? listing.type}</Field>
          <Field label="Price">{rupees(listing.price)}</Field>
          <Field label="Wants in return">{listing.wantInReturn ?? "—"}</Field>
          <Field label="Category">{categoryName(listing.categoryId)}</Field>
          <Field label="Condition">{CONDITION[listing.condition] ?? (listing.condition || "—")}</Field>
          <Field label="Area">{placeName(listing.location)}</Field>
          <Field label="Held by deal">{listing.dealId ? <Link href={`/deals/${listing.dealId}`} className="font-semibold text-violet">{listing.dealId}</Link> : "—"}</Field>
          <Field label="Listed">{formatDateTime(listing.createdAt)}</Field>
          <Field label="Updated">{formatDateTime(listing.updatedAt)}</Field>
          <Field label="Listing ID"><code className="text-xs">{listing.id}</code></Field>
          <Field label="Reports">{reported.length}</Field>
        </dl>
        {listing.description && <p className="border-t border-line px-4 py-3 text-sm whitespace-pre-line text-ink">{listing.description}</p>}
      </Card>

      <Card title={`Deals for this item (${related.length})`}>
        <Table head={["Deal", "Kind", "Asked by", "Status", "Started"]} empty={related.length === 0}>
          {related.map((d) => (
            <tr key={d.id} className="hover:bg-paper">
              <td className={cell}>
                <Link href={`/deals/${d.id}`} className="flex items-center gap-3 font-semibold hover:text-violet">
                  <Thumb src={d.offered?.photo ?? d.listing.photo} size={32} />
                  {d.offered ? `${d.offered.title} for ${d.listing.title}` : d.listing.title}
                </Link>
              </td>
              <td className={`${cell} capitalize text-muted`}>{d.kind}</td>
              <td className={cell}>{nameOf.get(d.requesterId) ?? d.people[d.requesterId]?.displayName ?? "Unknown"}</td>
              <td className={cell}><Badge value={d.status} /></td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(d.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
