import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, cell, FilterTabs, PageHeader, SearchBox, Table, Thumb, UserLink } from "@/components/ui";
import { categoryName, loadAll } from "@/lib/data";
import { formatDate, LISTING_TYPE, placeName, rupees } from "@/lib/format";

export const metadata: Metadata = { title: "Listings" };

const STATUSES = ["active", "reserved", "swapped", "sold", "draft", "paused", "removed"];

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; owner?: string }> }) {
  const { q = "", status = "all", owner } = await searchParams;
  const { listings, members } = await loadAll();
  const photoOf = new Map(members.map((m) => [m.uid, m.photoUrl]));
  const ownerName = owner ? members.find((m) => m.uid === owner)?.displayName : null;

  const base = owner ? listings.filter((l) => l.ownerId === owner) : listings;
  const term = q.trim().toLowerCase();
  const shown = base
    .filter((l) => status === "all" || l.status === status)
    .filter((l) => !term || [l.title, l.ownerName, l.id, placeName(l.location), categoryName(l.categoryId)].some((v) => v.toLowerCase().includes(term)));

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
          ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: base.filter((l) => l.status === s).length })).filter((o) => o.count > 0),
        ]}
      />
      <Card>
        <Table head={["Item", "Owner", "Type", "Price", "Wants", "Category", "Area", "Status", "Listed"]} empty={shown.length === 0}>
          {shown.map((l) => (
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
              <td className={cell}><Badge value={l.status} /></td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(l.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
