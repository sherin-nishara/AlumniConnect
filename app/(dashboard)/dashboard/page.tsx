import Link from "next/link";
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { getRoleDisplayLabel } from "@/lib/profile-rbac";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { prisma } from "@/lib/prisma";

export default async function DashboardPage() {
  const session = await auth();
  const u = session?.user;
  if (!u?.id) redirect("/login");

  if (u.role === "ADMIN") {
    redirect("/admin");
  }

  const su = toSessionUser(session!);
  const canUseConnections = can(su, "connection:create");

  const first = u.name?.trim()?.split(/\s+/)[0];
  const greetName = first || (u.role ? getRoleDisplayLabel(u.role) : "there");

  let stats: { label: string; value: string; hint: string }[] = [];

  if (u.role === "STUDENT") {
    const [apps, connections, posts] = await Promise.all([
      prisma.jobApplication.count({ where: { studentId: u.id } }),
      prisma.connectionRequest.count({
        where: {
          status: "ACCEPTED",
          OR: [{ fromId: u.id }, { toId: u.id }],
        },
      }),
      prisma.post.count({
        where: {
          author: { role: "ALUMNI", collegeVerificationStatus: "ACTIVE" },
        },
      }),
    ]);
    stats = [
      { label: "Applications", value: String(apps), hint: "Jobs you’ve applied to" },
      { label: "Connections", value: String(connections), hint: "Accepted network links" },
      { label: "Feed posts", value: String(posts), hint: "Alumni updates available" },
    ];
  } else if (u.role === "ALUMNI") {
    const [liveJobs, pendingJobs, applicants] = await Promise.all([
      prisma.job.count({ where: { postedById: u.id, status: "APPROVED" } }),
      prisma.job.count({ where: { postedById: u.id, status: "PENDING_APPROVAL" } }),
      prisma.jobApplication.count({ where: { job: { postedById: u.id } } }),
    ]);
    stats = [
      { label: "Live jobs", value: String(liveJobs), hint: "Approved listings" },
      { label: "Pending review", value: String(pendingJobs), hint: "Awaiting admin" },
      { label: "Applicants", value: String(applicants), hint: "Across your postings" },
    ];
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Welcome back, {greetName}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-600 dark:text-zinc-400 sm:text-base">
          {u.role === "STUDENT"
            ? "Catch up on alumni posts, explore jobs that match your skills, and grow your network."
            : "Share advice on the feed, post opportunities for students, and stay close to your campus community."}
        </p>
      </div>

      {stats.length > 0 ? (
        <div className="grid gap-4 sm:grid-cols-3">
          {stats.map((s) => (
            <Card
              key={s.label}
              className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 transition hover:shadow-lg dark:ring-zinc-800"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">{s.label}</p>
              <p className="mt-2 text-3xl font-semibold tabular-nums text-zinc-900 dark:text-white">
                {s.value}
              </p>
              <p className="mt-1 text-xs text-zinc-500">{s.hint}</p>
            </Card>
          ))}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Link href="/feed" className="group block transition duration-200 hover:-translate-y-0.5">
          <Card className="h-full border-0 p-5 shadow-md ring-1 ring-zinc-200/80 group-hover:ring-sky-200 dark:ring-zinc-800 dark:group-hover:ring-sky-800">
            <CardTitle>Feed</CardTitle>
            <CardDescription className="mt-2">
              See updates and advice from alumni in a focused stream.
            </CardDescription>
          </Card>
        </Link>

        <Link href="/jobs" className="group block transition duration-200 hover:-translate-y-0.5">
          <Card className="h-full border-0 p-5 shadow-md ring-1 ring-zinc-200/80 group-hover:ring-sky-200 dark:ring-zinc-800 dark:group-hover:ring-sky-800">
            <CardTitle>Jobs</CardTitle>
            <CardDescription className="mt-2">
              {u.role === "STUDENT"
                ? "Apply to approved roles and track your pipeline."
                : "Post roles, track approvals, and review applicants."}
            </CardDescription>
          </Card>
        </Link>

        <Link href="/network" className="group block transition duration-200 hover:-translate-y-0.5">
          <Card className="h-full border-0 p-5 shadow-md ring-1 ring-zinc-200/80 group-hover:ring-sky-200 dark:ring-zinc-800 dark:group-hover:ring-sky-800">
            <CardTitle>Network</CardTitle>
            <CardDescription className="mt-2">
              Search members by major and skills, and send connection requests.
            </CardDescription>
          </Card>
        </Link>

        {canUseConnections ? (
          <Link href="/messages" className="group block transition duration-200 hover:-translate-y-0.5">
            <Card className="h-full border-0 p-5 shadow-md ring-1 ring-zinc-200/80 group-hover:ring-sky-200 dark:ring-zinc-800 dark:group-hover:ring-sky-800">
              <CardTitle>Messages</CardTitle>
              <CardDescription className="mt-2">
                Chat with people you are connected with—connections unlock messaging.
              </CardDescription>
            </Card>
          </Link>
        ) : null}

        <Link href="/profile" className="group block transition duration-200 hover:-translate-y-0.5 sm:col-span-2">
          <Card className="h-full border-0 p-5 shadow-md ring-1 ring-zinc-200/80 group-hover:ring-sky-200 dark:ring-zinc-800 dark:group-hover:ring-sky-800">
            <CardTitle>Profile</CardTitle>
            <CardDescription className="mt-2">
              Keep your headline, skills, and resume link up to date for better matches.
            </CardDescription>
          </Card>
        </Link>
      </div>
    </div>
  );
}
