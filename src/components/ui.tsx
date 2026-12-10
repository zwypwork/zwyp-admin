import Link from "next/link";
import { clsx } from "clsx";
import type { ReactNode } from "react";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <img src="/icon.svg" alt="" className="size-8" />
      <span className="font-display text-xl text-ink-violet">zwyp</span>
      <span className="rounded-md bg-mist px-1.5 py-0.5 text-[11px] font-bold text-violet">Admin</span>
    </span>
  );
}

export function PageHeader({ title, detail, children }: { title: string; detail?: ReactNode; children?: ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="font-display text-[1.75rem] leading-tight text-ink-violet">{title}</h1>
        {detail && <p className="mt-1 text-sm text-muted">{detail}</p>}
      </div>
      {children}
    </header>
  );
}

export function Card({ title, action, children, className }: { title?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={clsx("rounded-xl bg-white ring-1 ring-line", className)}>
      {title && (
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <h2 className="text-[15px] font-semibold text-ink">{title}</h2>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, detail, href }: { label: string; value: ReactNode; detail?: ReactNode; href?: string }) {
  const body = (
    <>
      <span className="text-[13px] text-muted">{label}</span>
      <span className="font-display text-[1.75rem] leading-none text-ink-violet tabular-nums">{value}</span>
      {detail && <span className="text-xs text-muted">{detail}</span>}
    </>
  );
  const className = "flex flex-col gap-1.5 rounded-xl bg-white px-4 py-3.5 ring-1 ring-line";
  return href ? (
    <Link href={href} className={clsx(className, "transition-shadow hover:ring-lilac")}>
      {body}
    </Link>
  ) : (
    <div className={className}>{body}</div>
  );
}

const TONES: Record<string, string> = {
  active: "bg-success/10 text-success",
  completed: "bg-success/10 text-success",
  resolved: "bg-success/10 text-success",
  accepted: "bg-spark/10 text-violet",
  reserved: "bg-marigold/15 text-[#92400e]",
  pending: "bg-marigold/15 text-[#92400e]",
  countered: "bg-marigold/15 text-[#92400e]",
  open: "bg-marigold/15 text-[#92400e]",
  swapped: "bg-mist text-violet",
  sold: "bg-mist text-violet",
  removed: "bg-danger/10 text-danger",
  disabled: "bg-danger/10 text-danger",
  declined: "bg-black/5 text-muted",
  cancelled: "bg-black/5 text-muted",
  expired: "bg-black/5 text-muted",
  dismissed: "bg-black/5 text-muted",
  draft: "bg-black/5 text-muted",
  paused: "bg-black/5 text-muted",
};

export function Badge({ value, label }: { value: string; label?: string }) {
  return (
    <span className={clsx("inline-flex rounded-md px-2 py-0.5 text-xs font-semibold capitalize whitespace-nowrap", TONES[value] ?? "bg-black/5 text-muted")}>
      {label ?? value.replace(/_/g, " ")}
    </span>
  );
}

export function Avatar({ name, src, size = 32 }: { name: string; src?: string | null; size?: number }) {
  const style = { width: size, height: size };
  if (src) return <img src={src} alt="" style={style} className="shrink-0 rounded-full object-cover ring-1 ring-line" referrerPolicy="no-referrer" />;
  return (
    <span style={{ ...style, fontSize: size * 0.4 }} className="grid shrink-0 place-items-center rounded-full bg-mist font-bold text-violet">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}

export function Thumb({ src, size = 40 }: { src?: string | null; size?: number }) {
  const style = { width: size, height: size };
  return src ? (
    <img src={src} alt="" style={style} className="shrink-0 rounded-md object-cover ring-1 ring-line" />
  ) : (
    <span style={style} className="shrink-0 rounded-md bg-mist" />
  );
}

/** Links that set one query parameter, for status filters. */
export function FilterTabs({
  base,
  param,
  current,
  options,
  keep,
  allValue = "all",
}: {
  base: string;
  param: string;
  current: string;
  options: { value: string; label: string; count: number }[];
  keep?: Record<string, string>;
  /** The option that needs no query parameter (the page's default). */
  allValue?: string;
}) {
  return (
    <nav className="flex flex-wrap gap-1.5" aria-label="Filter">
      {options.map((option) => {
        const query = new URLSearchParams(keep);
        if (option.value !== allValue) query.set(param, option.value);
        const href = query.size ? `${base}?${query}` : base;
        const on = current === option.value;
        return (
          <Link
            key={option.value}
            href={href}
            aria-current={on ? "page" : undefined}
            className={clsx(
              "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition-colors",
              on ? "bg-violet text-white" : "bg-white text-ink ring-1 ring-line hover:bg-mist",
            )}
          >
            {option.label}
            <span className={clsx("tabular-nums text-xs", on ? "text-white/75" : "text-muted")}>{option.count}</span>
          </Link>
        );
      })}
    </nav>
  );
}

export function SearchBox({ placeholder, value, hidden }: { placeholder: string; value: string; hidden?: Record<string, string> }) {
  return (
    <form className="w-full sm:w-72" role="search">
      {hidden && Object.entries(hidden).map(([key, v]) => <input key={key} type="hidden" name={key} value={v} />)}
      <input
        type="search"
        name="q"
        defaultValue={value}
        placeholder={placeholder}
        className="h-10 w-full rounded-lg border border-line bg-white px-3 text-sm outline-none focus:border-spark"
      />
    </form>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead>
          <tr className="border-b border-line text-xs text-muted">
            {head.map((label) => (
              <th key={label} className="px-4 py-2.5 font-semibold whitespace-nowrap">
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">{children}</tbody>
      </table>
      {empty && <p className="px-4 py-10 text-center text-sm text-muted">Nothing here yet.</p>}
    </div>
  );
}

export const cell = "px-4 py-2.5 align-middle";

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-sm text-ink break-words">{children}</dd>
    </div>
  );
}

export function UserLink({ uid, name, photo }: { uid: string; name: string; photo?: string | null }) {
  return (
    <Link href={`/users/${uid}`} className="flex min-w-0 items-center gap-2 font-semibold text-ink hover:text-violet">
      <Avatar name={name} src={photo} size={24} />
      <span className="truncate">{name}</span>
    </Link>
  );
}

export const PAGE_SIZE = 25;

/** One page of rows, with the numbers the pager needs. Out-of-range pages clamp. */
export function paginate<T>(items: T[], pageParam: string | undefined, size = PAGE_SIZE) {
  const pages = Math.max(1, Math.ceil(items.length / size));
  const page = Math.min(pages, Math.max(1, Number.parseInt(pageParam ?? "1", 10) || 1));
  const start = (page - 1) * size;
  return { rows: items.slice(start, start + size), page, pages, total: items.length, from: items.length ? start + 1 : 0, to: Math.min(start + size, items.length) };
}

/** Previous and next links under a table, keeping the page's other filters. */
export function Pager({
  base,
  params,
  page,
  pages,
  total,
  from,
  to,
}: {
  base: string;
  params: Record<string, string | undefined>;
  page: number;
  pages: number;
  total: number;
  from: number;
  to: number;
}) {
  if (total === 0) return null;
  const href = (target: number) => {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) if (value && key !== "page") query.set(key, value);
    if (target > 1) query.set("page", String(target));
    return query.size ? `${base}?${query}` : base;
  };
  const link = "inline-flex h-9 items-center rounded-lg px-3 text-sm font-semibold ring-1 ring-line";
  return (
    <nav aria-label="Pages" className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-sm text-muted">
      <span className="tabular-nums">
        {from}–{to} of {total}
      </span>
      {pages > 1 && (
        <span className="flex items-center gap-2">
          {page > 1 ? <Link href={href(page - 1)} className={clsx(link, "bg-white text-ink hover:bg-mist")}>Previous</Link> : <span className={clsx(link, "opacity-40")}>Previous</span>}
          <span className="tabular-nums">
            Page {page} of {pages}
          </span>
          {page < pages ? <Link href={href(page + 1)} className={clsx(link, "bg-white text-ink hover:bg-mist")}>Next</Link> : <span className={clsx(link, "opacity-40")}>Next</span>}
        </span>
      )}
    </nav>
  );
}
