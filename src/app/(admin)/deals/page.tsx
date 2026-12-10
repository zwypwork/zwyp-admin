import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, cell, FilterTabs, PageHeader, paginate, Pager, SearchBox, Table, Thumb, UserLink } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { ago, formatDate, rupees } from "@/lib/format";

export const metadata: Metadata = { title: "Deals" };

const STATUSES = ["pending", "countered", "accepted", "completed", "declined", "cancelled", "expired"];

export default async function DealsPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; page?: string }> }) {
  const { q = "", status = "all", page: pageParam } = await searchParams;
  const { deals, members } = await loadAll();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();
  const member = new Map(members.map((m) => [m.uid, m]));
  const person = (uid: string, d: (typeof deals)[number]) => ({
    name: member.get(uid)?.displayName ?? d.people[uid]?.displayName ?? "Unknown",
    photo: member.get(uid)?.photoUrl ?? d.people[uid]?.photoUrl ?? null,
  });

  const term = q.trim().toLowerCase();
  const shown = deals
    .filter((d) => status === "all" || d.status === status)
    .filter((d) => {
      if (!term) return true;
      const names = [d.ownerId, d.requesterId].map((uid) => person(uid, d).name);
      return [d.id, d.listing.title ?? "", d.offered?.title ?? "", ...names].some((v) => v.toLowerCase().includes(term));
    });

  const page = paginate(shown, pageParam);

  return (
    <>
      <PageHeader title="Deals" detail={`${deals.length} swap offers and buy requests.`}>
        <SearchBox placeholder="Search item, person or deal ID" value={q} hidden={status !== "all" ? { status } : undefined} />
      </PageHeader>
      <FilterTabs
        base="/deals"
        param="status"
        current={status}
        options={[
          { value: "all", label: "All", count: deals.length },
          ...STATUSES.map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: deals.filter((d) => d.status === s).length })).filter((o) => o.count > 0),
        ]}
      />
      <Card>
        <Table head={["Item", "Kind", "Offered", "Owner", "Asked by", "Status", "Last message", "Started"]} empty={shown.length === 0}>
          {page.rows.map((d) => {
            const owner = person(d.ownerId, d);
            const requester = person(d.requesterId, d);
            return (
              <tr key={d.id} className="hover:bg-paper">
                <td className={`${cell} max-w-[240px]`}>
                  <Link href={`/deals/${d.id}`} className="flex items-center gap-3 font-semibold hover:text-violet">
                    <Thumb src={d.listing.photo} size={36} />
                    <span className="truncate">{d.listing.title ?? "Listing"}</span>
                  </Link>
                </td>
                <td className={`${cell} capitalize text-muted`}>{d.kind}</td>
                <td className={`${cell} max-w-[180px] truncate text-muted`}>{d.kind === "buy" ? rupees(d.price ?? d.listing.price) : d.offered?.title ?? "—"}</td>
                <td className={`${cell} max-w-[160px]`}><UserLink uid={d.ownerId} name={owner.name} photo={owner.photo} /></td>
                <td className={`${cell} max-w-[160px]`}><UserLink uid={d.requesterId} name={requester.name} photo={requester.photo} /></td>
                <td className={cell}><Badge value={d.status} /></td>
                <td className={`${cell} max-w-[200px] truncate text-muted`}>{d.lastMessage?.text ? `${d.lastMessage.text} · ${ago(d.lastMessage.at ?? null, now)}` : "—"}</td>
                <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(d.createdAt)}</td>
              </tr>
            );
          })}
        </Table>
        <Pager base="/deals" params={{ q, status: status === "all" ? undefined : status }} {...page} />
      </Card>
    </>
  );
}
