"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavLinkActive, type SidebarLink } from "@/lib/dashboard-nav";
import { NavIcon } from "./NavIcon";

export function MobileBottomNav({ links }: { links: SidebarLink[] }) {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-zinc-200/90 bg-white/95 pb-[env(safe-area-inset-bottom)] pt-1 shadow-[0_-4px_20px_rgba(0,0,0,0.06)] backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95 lg:hidden"
      aria-label="Mobile primary"
    >
      <ul className="mx-auto flex max-w-lg justify-around px-1">
        {links.map((item) => {
          const active = isNavLinkActive(pathname, item.href);
          return (
            <li key={item.href + item.label} className="flex-1">
              <Link
                href={item.href}
                className={`flex flex-col items-center gap-0.5 py-2 text-[10px] font-medium transition-colors duration-200 ${
                  active
                    ? "text-sky-600 dark:text-sky-400"
                    : "text-zinc-500 hover:text-zinc-800 dark:text-zinc-500 dark:hover:text-zinc-200"
                }`}
              >
                <NavIcon name={item.icon} className={active ? "text-sky-600 dark:text-sky-400" : ""} />
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
