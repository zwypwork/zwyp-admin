import type { Metadata } from "next";
import Link from "next/link";
import { ActionButton } from "@/components/action-button";
import { Badge, Card, cell, FilterTabs, PageHeader, paginate, Pager, Table, UserLink } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { formatDateTime } from "@/lib/format";
import { setReportStatus } from "../actions";

export const metadata: Metadata = { title: "Reports" };

export default async function ReportsPage({ searchParams }: { searchParams: Promise<{ status?: string; page?: string }> }) {
  const { status = "open", page: pageParam } = await searchParams;
  const { reports, members, listings } = await loadAll();
  const member = new Map(members.map((m) => [m.uid, m]));
  const listingById = new Map(listings.map((l) => [l.id, l]));
  const shown = reports.filter((r) => status === "all" || r.status === status);
  const page = paginate(shown, pageParam);

  return (
    <>
      <PageHeader title="Reports" detail="Listings and people that members flagged. Open the reported item to take it down or block the person." />
      <FilterTabs
        base="/reports"
        param="status"
        current={status}
        options={[
          { value: "open", label: "Open", count: reports.filter((r) => r.status === "open").length },
          { value: "resolved", label: "Resolved", count: reports.filter((r) => r.status === "resolved").length },
          { value: "dismissed", label: "Dismissed", count: reports.filter((r) => r.status === "dismissed").length },
          { value: "all", label: "All", count: reports.length },
        ]}
        allValue="open"
      />
      <Card>
        <Table head={["Reported", "Reason", "Details", "By", "Status", "When", ""]} empty={shown.length === 0}>
          {page.rows.map((r) => {
            const target = r.targetType === "user" ? member.get(r.targetId) : listingById.get(r.targetId);
            const targetState = r.targetType === "user" ? (member.get(r.targetId)?.disabled ? "disabled" : null) : listingById.get(r.targetId)?.status;
            return (
              <tr key={r.id} className="hover:bg-paper">
                <td className={cell}>
                  <Link href={r.targetType === "user" ? `/users/${r.targetId}` : `/listings/${r.targetId}`} className="font-semibold hover:text-violet">
                    {r.targetLabel || r.targetId}
                  </Link>
                  <span className="mt-0.5 flex items-center gap-1.5 text-xs capitalize text-muted">
                    {r.targetType}
                    {!target && " (gone)"}
                    {targetState && <Badge value={targetState} />}
                  </span>
                </td>
                <td className={`${cell} capitalize`}>{r.reason.replace(/_/g, " ")}</td>
                <td className={`${cell} max-w-[300px] text-muted`}>{r.details ?? "—"}</td>
                <td className={cell}>
                  <UserLink uid={r.reporterId} name={member.get(r.reporterId)?.displayName ?? "Unknown"} photo={member.get(r.reporterId)?.photoUrl} />
                </td>
                <td className={cell}>
                  <Badge value={r.status} />
                </td>
                <td className={`${cell} whitespace-nowrap text-muted`}>{formatDateTime(r.createdAt)}</td>
                <td className={`${cell} whitespace-nowrap`}>
                  {r.status === "open" ? (
                    <span className="flex gap-2">
                      <ActionButton action={setReportStatus.bind(null, r.id, "resolved")} label="Resolve" tone="quiet" />
                      <ActionButton action={setReportStatus.bind(null, r.id, "dismissed")} label="Dismiss" tone="quiet" />
                    </span>
                  ) : (
                    <ActionButton action={setReportStatus.bind(null, r.id, "open")} label="Reopen" tone="quiet" />
                  )}
                </td>
              </tr>
            );
          })}
        </Table>
        <Pager base="/reports" params={{ status: status === "open" ? undefined : status }} {...page} />
      </Card>
    </>
  );
}
