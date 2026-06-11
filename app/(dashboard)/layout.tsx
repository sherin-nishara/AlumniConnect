import { auth } from "@/auth";
import { MemberChrome } from "@/components/dashboard/MemberChrome";
import { AdminChrome } from "@/components/dashboard/AdminChrome";
import { PendingChrome } from "@/components/dashboard/PendingChrome";
import { shouldUseMemberShell } from "@/lib/dashboard-nav";
import Link from "next/link";
import { SignOutForm } from "@/components/SignOutForm";

export default async function DashboardGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();
  const user = session?.user;

  if (!user) {
    return <>{children}</>;
  }

  const { collegeVerificationStatus, role } = user;

  if (collegeVerificationStatus === "PENDING") {
    return <PendingChrome user={user}>{children}</PendingChrome>;
  }

  if (role === "ADMIN") {
    return <AdminChrome user={user}>{children}</AdminChrome>;
  }

  if (shouldUseMemberShell(role, collegeVerificationStatus)) {
    return <MemberChrome user={user}>{children}</MemberChrome>;
  }

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100">
      <header className="border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3">
          <Link href="/dashboard" className="font-semibold">
            Campus Connect
          </Link>
          <div className="flex items-center gap-2 text-sm text-zinc-600">
            <span className="max-w-[12rem] truncate">{user.email}</span>
            <SignOutForm />
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-8">{children}</main>
    </div>
  );
}
