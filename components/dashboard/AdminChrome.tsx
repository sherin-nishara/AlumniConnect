import Link from "next/link";
import { SignOutForm } from "@/components/SignOutForm";
import { NotificationBell } from "@/components/NotificationBell";

type Props = {
  user: { name?: string | null; email?: string | null };
  children: React.ReactNode;
};

export function AdminChrome({ user, children }: Props) {
  return (
    <div className="min-h-screen bg-[#f0f2f5] text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="sticky top-0 z-30 border-b border-zinc-200/80 bg-white/95 shadow-sm backdrop-blur-md dark:border-zinc-800 dark:bg-zinc-950/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3">
          <Link href="/admin" className="flex items-center gap-2 text-lg font-semibold text-zinc-900 dark:text-white">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-violet-600 to-fuchsia-600 text-sm font-bold text-white shadow-md">
              A
            </span>
            Admin console
          </Link>
          <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            <NotificationBell />
            <span className="hidden max-w-[14rem] truncate sm:inline">{user.email}</span>
            <SignOutForm />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
    </div>
  );
}
