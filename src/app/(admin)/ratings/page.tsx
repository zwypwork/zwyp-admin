import type { Metadata } from "next";
import Link from "next/link";
import { Card, cell, PageHeader, paginate, Pager, Table, UserLink } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { formatDate } from "@/lib/format";

export const metadata: Metadata = { title: "Ratings" };

export default async function RatingsPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await searchParams;
  const { ratings, members } = await loadAll();
  const page = paginate(ratings, pageParam);
  const member = new Map(members.map((m) => [m.uid, m]));
  const average = ratings.length ? (ratings.reduce((s, r) => s + r.stars, 0) / ratings.length).toFixed(1) : "—";

  return (
    <>
      <PageHeader title="Ratings" detail={`${ratings.length} ratings, ${average} average.`} />
      <Card>
        <Table head={["Stars", "From", "To", "Review", "Deal", "Date"]} empty={ratings.length === 0}>
          {page.rows.map((r) => (
            <tr key={r.id} className="hover:bg-paper">
              <td className={`${cell} whitespace-nowrap text-marigold`}>{"★".repeat(r.stars)}<span className="text-line">{"★".repeat(5 - r.stars)}</span></td>
              <td className={cell}><UserLink uid={r.raterId} name={member.get(r.raterId)?.displayName ?? r.raterName} photo={member.get(r.raterId)?.photoUrl} /></td>
              <td className={cell}><UserLink uid={r.rateeId} name={member.get(r.rateeId)?.displayName ?? "Unknown"} photo={member.get(r.rateeId)?.photoUrl} /></td>
              <td className={`${cell} max-w-[320px] text-muted`}>{r.review ?? "—"}</td>
              <td className={cell}><Link href={`/deals/${r.dealId}`} className="font-semibold text-violet">Open</Link></td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(r.createdAt)}</td>
            </tr>
          ))}
        </Table>
        <Pager base="/ratings" params={{}} {...page} />
      </Card>
    </>
  );
}
