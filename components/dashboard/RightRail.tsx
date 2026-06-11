import Link from "next/link";
import { auth } from "@/auth";
import { getRightRailForUser } from "@/lib/right-rail-data";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";

export async function RightRail() {
  const session = await auth();
  const u = session?.user;
  if (!u?.id || (u.role !== "STUDENT" && u.role !== "ALUMNI")) return null;

  const data = await getRightRailForUser(u.id, u.role);
  if (!data) return null;

  if (data.role === "STUDENT") {
    return (
      <div className="space-y-4">
        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">Suggested jobs</CardTitle>
          <CardDescription className="mt-1">Matched to your skills when possible.</CardDescription>
          <ul className="mt-4 space-y-3">
            {data.suggestedJobs.length === 0 ? (
              <li className="text-sm text-zinc-500">No open roles yet.</li>
            ) : (
              data.suggestedJobs.map((j) => (
                <li key={j.id}>
                  <Link
                    href="/jobs"
                    className="block rounded-lg px-2 py-1.5 transition hover:bg-zinc-100 dark:hover:bg-zinc-800/80"
                  >
                    <span className="font-medium text-zinc-900 dark:text-white">{j.title}</span>
                    <span className="block text-xs text-zinc-500">{j.company}</span>
                  </Link>
                </li>
              ))
            )}
          </ul>
          <Link
            href="/jobs"
            className="mt-3 inline-block text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            View all jobs
          </Link>
        </Card>

        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">Recommended alumni</CardTitle>
          <CardDescription className="mt-1">Based on shared skills.</CardDescription>
          <ul className="mt-4 space-y-3">
            {data.alumni.length === 0 ? (
              <li className="text-sm text-zinc-500">Add skills to your profile for better matches.</li>
            ) : (
              data.alumni.map((a) => (
                <li key={a.id} className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-indigo-100 text-sm font-semibold text-sky-800 dark:from-sky-900/40 dark:to-indigo-900/40 dark:text-sky-200">
                    {(a.name ?? "?").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-zinc-900 dark:text-white">
                      {a.name ?? "Alumni"}
                    </p>
                    {a.profile?.headline ? (
                      <p className="truncate text-xs text-zinc-500">{a.profile.headline}</p>
                    ) : null}
                  </div>
                </li>
              ))
            )}
          </ul>
          <Link
            href="/network"
            className="mt-3 inline-block text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            Explore network
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Card className="border-0 p-5 shadow-md ring-1 ring-amber-200/80 dark:ring-amber-900/40">
        <CardTitle className="text-base">Your pipeline</CardTitle>
        <CardDescription className="mt-1">Jobs and applicants at a glance.</CardDescription>
        <dl className="mt-4 grid gap-3 text-sm">
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500">Pending approval</dt>
            <dd className="font-semibold tabular-nums text-zinc-900 dark:text-white">
              {data.pendingJobCount}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500">Live listings</dt>
            <dd className="font-semibold tabular-nums text-zinc-900 dark:text-white">
              {data.liveJobsCount}
            </dd>
          </div>
          <div className="flex justify-between gap-2">
            <dt className="text-zinc-500">Total applicants</dt>
            <dd className="font-semibold tabular-nums text-zinc-900 dark:text-white">
              {data.totalApplicants}
            </dd>
          </div>
        </dl>
        <Link
          href="/jobs"
          className="mt-4 inline-block text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
        >
          Manage jobs
        </Link>
      </Card>
    </div>
  );
}
