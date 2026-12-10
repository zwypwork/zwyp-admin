"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { clsx } from "clsx";

export function Nav({ items }: { items: { href: string; label: string; count?: number; alert?: boolean }[] }) {
  const pathname = usePathname();
  return (
    <nav className="flex gap-1 overflow-x-auto lg:flex-col" aria-label="Admin">
      {items.map((item) => {
        const on = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={on ? "page" : undefined}
            className={clsx(
              "flex shrink-0 items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm font-semibold transition-colors",
              on ? "bg-violet text-white" : "text-ink hover:bg-mist",
            )}
          >
            {item.label}
            {item.count != null && (
              <span
                className={clsx(
                  "text-xs tabular-nums",
                  item.alert && !on ? "rounded-md bg-marigold/20 px-1.5 font-bold text-[#92400e]" : on ? "text-white/75" : "text-muted",
                )}
              >
                {item.count}
              </span>
            )}
          </Link>
        );
      })}
    </nav>
  );
}
