import Link from "next/link";
import { SignOutForm } from "@/components/SignOutForm";
import { NotificationBell } from "@/components/NotificationBell";
import { getMemberSidebarNav, getMobileNav } from "@/lib/dashboard-nav";
import { SidebarNav } from "./SidebarNav";
import { MobileBottomNav } from "./MobileBottomNav";
import { TopSearchBar } from "./TopSearchBar";
import { RightRail } from "./RightRail";
import type { Role } from "@prisma/client";

type Props = {
  user: {
    name?: string | null;
    email?: string | null;
    image?: string | null;
    role: Role;
  };
  children: React.ReactNode;
};

export async function MemberChrome({ user, children }: Props) {
  const sidebar = getMemberSidebarNav();
  const mobile = getMobileNav();

  return (
    <div className="min-h-screen bg-[#f0f2f5] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/90 shadow-sm backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/90">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3">
          <Link
            href="/dashboard"
            className="flex shrink-0 items-center gap-2 text-lg font-semibold tracking-tight text-zinc-900 dark:text-white"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-sm font-bold text-white shadow-md">
              CC
            </span>
            <span className="hidden sm:inline">Campus Connect</span>
          </Link>

          <TopSearchBar />

          <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
            <NotificationBell />
            <Link
              href="/profile"
              className="relative flex h-9 w-9 items-center justify-center overflow-hidden rounded-full bg-zinc-200 ring-2 ring-white dark:bg-zinc-800 dark:ring-zinc-950"
              title="Profile"
            >
              {user.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- user-supplied URL from profile
                <img src={user.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  {(user.name ?? user.email ?? "?").slice(0, 1).toUpperCase()}
                </span>
              )}
            </Link>
            <span className="hidden max-w-[10rem] truncate text-sm text-zinc-500 lg:inline">
              {user.email}
            </span>
            <SignOutForm />
          </div>
        </div>
      </header>

      <div className="mx-auto flex max-w-[1400px] gap-6 px-4 pb-28 pt-6 lg:pb-10">
        <aside className="hidden w-56 shrink-0 lg:block xl:w-60">
          <div className="sticky top-24 rounded-2xl border-0 bg-white p-3 shadow-md ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-800">
            <SidebarNav links={sidebar} />
          </div>
        </aside>

        <main className="min-h-[calc(100vh-8rem)] min-w-0 flex-1">{children}</main>

        <aside className="hidden w-72 shrink-0 xl:block">
          <div className="sticky top-24">
            <RightRail />
          </div>
        </aside>
      </div>

      <MobileBottomNav links={mobile} />
    </div>
  );
}
