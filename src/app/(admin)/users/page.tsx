import type { Metadata } from "next";
import Link from "next/link";
import { Badge, Card, cell, FilterTabs, PageHeader, paginate, Pager, SearchBox, Table, UserLink } from "@/components/ui";
import { loadAll } from "@/lib/data";
import { ago, formatDate, placeName, PROVIDER } from "@/lib/format";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ q?: string; setup?: string; page?: string }> }) {
  const { q = "", setup = "all", page: pageParam } = await searchParams;
  const { members, listings, deals } = await loadAll();
  // eslint-disable-next-line react-hooks/purity
  const now = Date.now();

  const listed = new Map<string, { total: number; live: number }>();
  for (const l of listings) {
    const entry = listed.get(l.ownerId) ?? { total: 0, live: 0 };
    entry.total += 1;
    if (l.status === "active") entry.live += 1;
    listed.set(l.ownerId, entry);
  }
  const dealCount = new Map<string, number>();
  for (const d of deals) for (const uid of [d.ownerId, d.requesterId]) dealCount.set(uid, (dealCount.get(uid) ?? 0) + 1);

  const groups = {
    all: members,
    yes: members.filter((m) => m.onboarded),
    no: members.filter((m) => m.hasProfile && !m.onboarded),
    none: members.filter((m) => !m.hasProfile),
  };
  const term = q.trim().toLowerCase();
  const shown = (groups[setup as keyof typeof groups] ?? members).filter(
    (m) => !term || [m.displayName, m.email ?? "", m.uid, placeName(m.location)].some((v) => v.toLowerCase().includes(term)),
  );

  const page = paginate(shown, pageParam);

  return (
    <>
      <PageHeader title="Users" detail={`${members.length} accounts. Includes people who signed in but never got a profile.`}>
        <SearchBox placeholder="Search name, email, city or ID" value={q} hidden={setup !== "all" ? { setup } : undefined} />
      </PageHeader>
      <FilterTabs
        base="/users"
        param="setup"
        current={setup}
        options={[
          { value: "all", label: "Everyone", count: groups.all.length },
          { value: "yes", label: "Finished setup", count: groups.yes.length },
          { value: "no", label: "Skipped setup", count: groups.no.length },
          { value: "none", label: "No profile", count: groups.none.length },
        ]}
      />
      <Card>
        <Table head={["User", "Email", "Signs in with", "Area", "Listings", "Deals", "Setup", "Joined", "Last active"]} empty={shown.length === 0}>
          {page.rows.map((m) => {
            const own = listed.get(m.uid);
            return (
              <tr key={m.uid} className="hover:bg-paper">
                <td className={`${cell} max-w-[220px]`}>
                  <UserLink uid={m.uid} name={m.displayName} photo={m.photoUrl} />
                </td>
                <td className={`${cell} max-w-[240px] truncate text-muted`}>{m.email ?? "—"}</td>
                <td className={`${cell} whitespace-nowrap text-muted`}>{m.providers.map((p) => PROVIDER[p] ?? p).join(", ") || "—"}</td>
                <td className={`${cell} whitespace-nowrap text-muted`}>{placeName(m.location)}</td>
                <td className={`${cell} tabular-nums`}>
                  {own ? (
                    <Link href={`/listings?owner=${m.uid}`} className="font-semibold text-violet">
                      {own.total}
                      <span className="font-normal text-muted"> ({own.live} live)</span>
                    </Link>
                  ) : (
                    <span className="text-muted">0</span>
                  )}
                </td>
                <td className={`${cell} tabular-nums`}>{dealCount.get(m.uid) ?? 0}</td>
                <td className={cell}>
                  {m.disabled ? <Badge value="disabled" /> : m.onboarded ? <Badge value="completed" label="Done" /> : m.hasProfile ? <Badge value="pending" label="Skipped" /> : <Badge value="draft" label="No profile" />}
                </td>
                <td className={`${cell} whitespace-nowrap text-muted`}>{formatDate(m.createdAt)}</td>
                <td className={`${cell} whitespace-nowrap text-muted`}>{ago(m.lastSignIn, now)}</td>
              </tr>
            );
          })}
        </Table>
        <Pager base="/users" params={{ q, setup: setup === "all" ? undefined : setup }} {...page} />
      </Card>
    </>
  );
}
