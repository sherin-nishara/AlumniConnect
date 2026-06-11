import Link from "next/link";
import { SignOutForm } from "@/components/SignOutForm";

type Props = {
  user: { email?: string | null };
  children: React.ReactNode;
};

export function PendingChrome({ user, children }: Props) {
  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/pending" className="font-semibold text-zinc-900 dark:text-white">
            Campus Connect
          </Link>
          <div className="flex items-center gap-2 text-sm text-zinc-600 dark:text-zinc-400">
            <span className="max-w-[12rem] truncate">{user.email}</span>
            <SignOutForm />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
    </div>
  );
}
