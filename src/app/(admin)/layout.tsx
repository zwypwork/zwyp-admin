import { Nav } from "@/components/nav";
import { Logo } from "@/components/ui";
import { requireAdmin } from "@/lib/auth";
import { RefreshButton } from "@/components/refresh-button";
import { loadAll } from "@/lib/data";
import { findIssues, issueCount } from "@/lib/issues";
import { signOut } from "../login/actions";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const data = await loadAll();
  const openReports = data.reports.filter((r) => r.status === "open").length;
  const issues = issueCount(findIssues(data));

  return (
    <div className="lg:grid lg:grid-cols-[220px_1fr]">
      <aside className="sticky top-0 z-10 flex flex-col gap-4 border-b border-line bg-white/90 px-4 py-3 backdrop-blur lg:h-dvh lg:border-r lg:border-b-0 lg:py-5">
        <div className="flex items-center justify-between">
          <Logo />
          <form action={signOut} className="lg:hidden">
            <button className="text-sm font-semibold text-muted hover:text-ink">Sign out</button>
          </form>
        </div>
        <Nav
          items={[
            { href: "/", label: "Overview" },
            { href: "/issues", label: "Issues", count: issues, alert: issues > 0 },
            { href: "/users", label: "Users", count: data.members.length },
            { href: "/listings", label: "Listings", count: data.listings.length },
            { href: "/deals", label: "Deals", count: data.deals.length },
            { href: "/ratings", label: "Ratings", count: data.ratings.length },
            { href: "/reports", label: "Reports", count: openReports, alert: openReports > 0 },
            { href: "/activity", label: "Activity" },
          ]}
        />
        <div className="hidden lg:block">
          <RefreshButton fetchedAt={data.fetchedAt.toISOString()} />
        </div>
        <form action={signOut} className="mt-auto hidden lg:block">
          <button className="w-full rounded-lg px-3 py-2 text-left text-sm font-semibold text-muted hover:bg-mist hover:text-ink">Sign out</button>
        </form>
      </aside>
      <main className="mx-auto flex w-full max-w-[1280px] min-w-0 flex-col gap-5 px-4 py-6 sm:px-6 lg:px-8">{children}</main>
    </div>
  );
}
