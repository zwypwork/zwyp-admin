import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, cell, FilterTabs, PageHeader, Table, UserLink } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { formatDateTime } from "@/lib/format";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status = "all" } = await searchParams;
  const { reports, members } = await loadAll();
  const member = new Map(members.map((m) => [m.uid, m]));
  const shown = reports.filter((r) => status === "all" || r.status === status);

  return (
    <>
      <PageHeader title="Reports" detail="Listings and people that members flagged." />
      <FilterTabs
        base="/reports"
        param="status"
        current={status}
        options={[
          { value: "all", label: "All", count: reports.length },
          { value: "open", label: "Open", count: reports.filter((r) => r.status === "open").length },
          { value: "resolved", label: "Resolved", count: reports.filter((r) => r.status === "resolved").length },
          { value: "dismissed", label: "Dismissed", count: reports.filter((r) => r.status === "dismissed").length },
        ]}
      />
      <Card>
        <Table head={["Reported", "Reason", "Details", "By", "Status", "When"]} empty={shown.length === 0}>
          {shown.map((r) => (
            <tr key={r.id} className="hover:bg-paper">
              <td className={cell}>
                <Link href={r.targetType === "user" ? `/users/${r.targetId}` : `/listings/${r.targetId}`} className="font-semibold hover:text-violet">
                  {r.targetLabel || r.targetId}
                </Link>
                <span className="block text-xs capitalize text-muted">{r.targetType}</span>
              </td>
              <td className={`${cell} capitalize`}>{r.reason.replace(/_/g, " ")}</td>
              <td className={`${cell} max-w-[320px] text-muted`}>{r.details ?? "—"}</td>
              <td className={cell}><UserLink uid={r.reporterId} name={member.get(r.reporterId)?.displayName ?? "Unknown"} photo={member.get(r.reporterId)?.photoUrl} /></td>
              <td className={cell}><Badge value={r.status} /></td>
              <td className={`${cell} whitespace-nowrap text-muted`}>{formatDateTime(r.createdAt)}</td>
            </tr>
          ))}
        </Table>
      </Card>
    </>
  );
}
