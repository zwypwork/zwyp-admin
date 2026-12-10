import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, cell, FilterTabs, PageHeader, paginate, Pager, SearchBox, Table, Thumb, UserLink } from "@/components/ui";
import { categoryName, loadAll } from "@/lib/data";
import { ActionButton } from "@/components/action-button";
import { releaseAllStuck } from "../actions";
import { formatDate, LISTING_TYPE, placeName, rupees } from "@/lib/format";

export const metadata: Metadata = { title: "Listings" };

const STATUSES = ["active", "reserved", "swapped", "sold", "draft", "paused", "removed"];

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; owner?: string; page?: string }> }) {
  const { q = "", status = "all", owner, page: pageParam } = await searchParams;
  const { listings, members } = await loadAll();
  const photoOf = new Map(members.map((m) => [m.uid, m.photoUrl]));
  const ownerName = owner ? members.find((m) => m.uid === owner)?.displayName : null;

  const base = owner ? listings.filter((l) => l.ownerId === owner) : listings;
  const stuck = base.filter((l) => l.stuck);
  const term = q.trim().toLowerCase();
  const shown = base
    .filter((l) => status === "all" || (status === "stuck" ? l.stuck : l.status === status))
    .filter((l) => !term || [l.title, l.ownerName, l.id, placeName(l.location), categoryName(l.categoryId)].some((v) => v.toLowerCase().includes(term)));

  const page = paginate(shown, pageParam);
  const hidden: Record<string, string> = {};
  if (status !== "all") hidden.status = status;
  if (owner) hidden.owner = owner;

  return (
    <>
      <PageHeader title={ownerName ? `Listings by ${ownerName}` : "Listings"} detail={owner ? <Link href="/listings" className="font-semibold text-violet">Show everyone&apos;s</Link> : `${listings.length} listings in every state.`}>
        <SearchBox placeholder="Search title, owner, area or category" value={q} hidden={hidden} />
      </PageHeader>
      <FilterTabs
        base="/listings"
        keep={owner ? { owner } : undefined}
        param="status"
        current={status}
        options={[
          { value: "all", label: "All", count: base.length },
          ...(base.some((l) => l.stuck) ? [{ value: "stuck", label: "Stuck reserved", count: base.filter((l) => l.stuck).length }] : []),
          ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: base.filter((l) => l.status === s).length })).filter((o) => o.count > 0),
        ]}
      />
      {stuck.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-marigold/12 px-4 py-3 ring-1 ring-marigold/30">
          <p className="text-sm text-ink">
            <span className="font-semibold">{stuck.length === 1 ? "1 item is" : `${stuck.length} items are`} stuck as reserved.</span>{" "}
            <span className="text-muted">Their deal was cancelled, declined or removed, so they should be back on Browse.</span>
          </p>
          <ActionButton
            action={releaseAllStuck.bind(null, stuck.map((l) => l.id))}
            label={stuck.length === 1 ? "Put it back on Browse" : `Put all ${stuck.length} back on Browse`}
            confirmText="Put these items back on Browse for everyone? Items a live deal still holds are skipped."
          />
        </div>
      )}
      <Card>
        <Table head={["Item", "Owner", "Type", "Price", "Wants", "Category", "Area", "Status", "Listed"]} empty={shown.length === 0}>
          {page.rows.map((l) => (
            <tr key={l.id} className="hover:bg-paper">
              <td className={`${cell} max-w-[260px]`}>
                <Link href={`/listings/${l.id}`} className="flex items-center gap-3 font-semibold hover:text-violet">
                  <Thumb src={l.photos[0]} size={40} />
                  <span className="truncate">{l.title}</span>
                </Link>
              </td>
              <td className={`${cell} max-w-[180px]`}><UserLink uid={l.ownerId} name={l.ownerName} photo={photoOf.get(l.ownerId)} /></td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{LISTING_TYPE[l.type] ?? l.type}</td>
              <td className={`${cell} whitespace-nowrap tabular-nums`}>{rupees(l.price)}</td>
              <td className={`${cell} max-w-[160px] truncate text-muted`}>{l.wantInReturn ?? "—"}</td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{categoryName(l.categoryId)}</td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{placeName(l.location)}</td>
              <td className={cell}>{l.stuck ? <Badge value="removed" label="Stuck reserved" /> : <Badge value={l.status} />}</td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(l.createdAt)}</td>
            </tr>
          ))}
        </Table>
        <Pager base="/listings" params={{ q, owner, status: status === "all" ? undefined : status }} {...page} />
      </Card>
    </>
  );
}
