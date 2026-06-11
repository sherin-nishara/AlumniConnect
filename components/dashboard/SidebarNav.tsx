"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavLinkActive, type SidebarLink } from "@/lib/dashboard-nav";
import { NavIcon } from "./NavIcon";

export function SidebarNav({ links }: { links: SidebarLink[] }) {
  const pathname = usePathname();

  return (
    <nav className="flex flex-col gap-1" aria-label="Main">
      {links.map((item) => {
        const active = isNavLinkActive(pathname, item.href);
        return (
          <Link
            key={item.href + item.label}
            href={item.href}
            className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 ${
              active
                ? "bg-zinc-200/90 text-zinc-900 dark:bg-zinc-800 dark:text-white"
                : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800/80 dark:hover:text-white"
            }`}
          >
            <span
              className={
                active
                  ? "text-sky-600 dark:text-sky-400"
                  : "text-zinc-400 group-hover:text-sky-600 dark:group-hover:text-sky-400"
              }
            >
              <NavIcon name={item.icon} />
            </span>
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
