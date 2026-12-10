import type { Metadata } from "next";
import Link from "next/link";
import { Card, cell, PageHeader, paginate, Pager, Table } from "@/components/ui";
import { loadActivity } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Activity" };

const ACTION: Record<string, string> = {
  "listing.release": "Put back on Browse",
  "listing.remove": "Took down listing",
  "listing.restore": "Restored listing",
  "deal.close": "Closed offer",
  "report.resolved": "Resolved report",
  "report.dismissed": "Dismissed report",
  "report.open": "Reopened report",
  "user.disable": "Blocked sign-in",
  "user.enable": "Allowed sign-in",
};

const HREF: Record<string, string> = { listing: "/listings/", deal: "/deals/", user: "/users/", report: "/reports?status=all&" };

export default async function ActivityPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const { page: pageParam } = await searchParams;
  const entries = await loadActivity();
  const page = paginate(entries, pageParam);

  return (
    <>
      <PageHeader title="Activity" detail="Every change made from this dashboard, newest first." />
      <Card>
        <Table head={["What", "On", "Note", "By", "When"]} empty={entries.length === 0}>
          {page.rows.map((e) => (
            <tr key={e.id} className="hover:bg-paper">
              <td className={`${cell} font-semibold whitespace-nowrap`}>{ACTION[e.action] ?? e.action}</td>
              <td className={`${cell} max-w-[280px] truncate`}>
                {e.targetType === "report" ? (
                  <span>{e.targetLabel ?? e.targetId}</span>
                ) : (
                  <Link href={`${HREF[e.targetType] ?? "/"}${e.targetId}`} className="text-violet hover:underline">
                    {e.targetLabel ?? e.targetId}
                  </Link>
                )}
              </td>
              <td className={`${cell} max-w-[300px] text-muted`}>{e.detail ?? "—"}</td>
              <td className={`${cell} text-muted`}>{e.by}</td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDateTime(e.at)}</td>
            </tr>
          ))}
        </Table>
        <Pager base="/activity" params={{}} {...page} />
      </Card>
    </>
  );
}
