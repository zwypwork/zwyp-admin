import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge, Card, Field, Thumb, UserLink } from "@/components/ui";
import { loadAll, loadMessages } from "@/lib/data";
import { formatDateTime, rupees } from "@/lib/format";

export const metadata: Metadata = { title: "Deal" };

export default async function DealPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { deals, members, ratings } = await loadAll();
  const deal = deals.find((d) => d.id === id);
  if (!deal) notFound();

  const messages = await loadMessages(id);
  const member = new Map(members.map((m) => [m.uid, m]));
  const name = (uid: string) => member.get(uid)?.displayName ?? deal.people[uid]?.displayName ?? "Unknown";
  const photo = (uid: string) => member.get(uid)?.photoUrl ?? deal.people[uid]?.photoUrl ?? null;
  const dealRatings = ratings.filter((r) => r.dealId === id);

  return (
    <>
      <Link href="/deals" className="text-sm font-semibold text-violet">← All deals</Link>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="font-display text-[1.75rem] leading-tight text-ink-violet">
          {deal.kind === "buy" ? "Buy request" : "Swap offer"}: {deal.listing.title ?? "Listing"}
        </h1>
        <Badge value={deal.status} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Card title="Asked for">
          <ItemRow id={deal.listing.id} title={deal.listing.title} photo={deal.listing.photo} />
          <div className="border-t border-line px-4 py-3 text-sm">Owner: <UserInline uid={deal.ownerId} name={name(deal.ownerId)} photo={photo(deal.ownerId)} /></div>
        </Card>
        <Card title={deal.kind === "buy" ? "Paying" : "Offered in return"}>
          {deal.kind === "buy" ? (
            <p className="px-4 py-4 font-display text-2xl text-ink-violet">{rupees(deal.price ?? deal.listing.price)}</p>
          ) : (
            <ItemRow id={deal.offered?.id} title={deal.offered?.title} photo={deal.offered?.photo} />
          )}
          <div className="border-t border-line px-4 py-3 text-sm">Asked by: <UserInline uid={deal.requesterId} name={name(deal.requesterId)} photo={photo(deal.requesterId)} /></div>
        </Card>
      </div>

      <Card title="Details">
        <dl className="grid gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Deal ID"><code className="text-xs">{deal.id}</code></Field>
          <Field label="Started">{formatDateTime(deal.createdAt)}</Field>
          <Field label="Updated">{formatDateTime(deal.updatedAt)}</Field>
          <Field label="Expires">{formatDateTime(deal.expiresAt)}</Field>
          <Field label="Marked done by">{deal.doneBy.map(name).join(", ") || "—"}</Field>
          <Field label="Cancelled by">{deal.cancelledBy ? name(deal.cancelledBy) : "—"}</Field>
          <Field label="Items held">{deal.listingIds.length}</Field>
          <Field label="Ratings">{dealRatings.map((r) => `${r.raterName}: ${r.stars}★`).join(", ") || "—"}</Field>
        </dl>
        {deal.note && <p className="border-t border-line px-4 py-3 text-sm"><span className="text-muted">Note with the offer: </span>{deal.note}</p>}
      </Card>

      <Card title={`Chat (${messages.length})`}>
        {messages.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-muted">No messages. Chat opens once a deal is accepted.</p>
        ) : (
          <ol className="flex flex-col gap-2 p-4">
            {messages.map((m) => {
              const mine = m.senderId === deal.ownerId;
              return (
                <li key={m.id} className={`flex max-w-[80%] flex-col gap-0.5 ${mine ? "self-end items-end" : "items-start"}`}>
                  <span className="text-xs text-muted">{name(m.senderId)} · {formatDateTime(m.createdAt)}</span>
                  <span className={`rounded-xl px-3 py-2 text-sm whitespace-pre-line ${mine ? "bg-violet text-white" : "bg-mist text-ink"}`}>{m.text}</span>
                </li>
              );
            })}
          </ol>
        )}
      </Card>
    </>
  );
}

function ItemRow({ id, title, photo }: { id?: string; title?: string; photo?: string }) {
  const body = (
    <>
      <Thumb src={photo} size={56} />
      <span className="font-semibold">{title ?? "—"}</span>
    </>
  );
  return id ? (
    <Link href={`/listings/${id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-paper">{body}</Link>
  ) : (
    <div className="flex items-center gap-3 px-4 py-3">{body}</div>
  );
}

function UserInline({ uid, name, photo }: { uid: string; name: string; photo: string | null }) {
  return <span className="inline-flex align-middle"><UserLink uid={uid} name={name} photo={photo} /></span>;
}
