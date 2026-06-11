"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Tab = "users" | "jobs" | "reports" | "audit";

type Stats = {
  totalStudents: number;
  totalAlumni: number;
  jobsPosted: number;
  pendingJobs: number;
  openReports: number;
};

type UserRow = {
  id: string;
  email: string;
  name: string | null;
  role: string;
  collegeVerificationStatus: string;
};

type PendingJob = {
  id: string;
  title: string;
  company: string;
  description: string;
  createdAt: string;
  postedBy: { id: string; name: string | null; email: string };
};

export default function AdminPage() {
  const [tab, setTab] = useState<Tab>("users");
  const [stats, setStats] = useState<Stats | null>(null);
  const [statsLoading, setStatsLoading] = useState(true);
  const [users, setUsers] = useState<UserRow[]>([]);
  const [jobs, setJobs] = useState<PendingJob[]>([]);
  const [reports, setReports] = useState<{ id: string; reason: string; status: string }[]>([]);
  const [logs, setLogs] = useState<{ id: string; action: string; createdAt: string }[]>([]);
  const [loading, setLoading] = useState(false);

  const loadStats = useCallback(async () => {
    setStatsLoading(true);
    try {
      const res = await fetch("/api/admin/stats");
      if (res.ok) {
        const d = await res.json();
        setStats({
          totalStudents: d.totalStudents,
          totalAlumni: d.totalAlumni,
          jobsPosted: d.jobsPosted,
          pendingJobs: d.pendingJobs,
          openReports: d.openReports,
        });
      }
    } finally {
      setStatsLoading(false);
    }
  }, []);

  async function loadUsers() {
    setLoading(true);
    const res = await fetch("/api/admin/users");
    if (res.ok) {
      const d = await res.json();
      setUsers(d.users ?? []);
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not load users.");
    }
    setLoading(false);
  }

  async function loadJobs() {
    setLoading(true);
    const res = await fetch("/api/admin/jobs");
    if (res.ok) {
      const d = await res.json();
      setJobs(d.jobs ?? []);
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not load jobs.");
    }
    setLoading(false);
  }

  async function loadReports() {
    setLoading(true);
    const res = await fetch("/api/admin/reports");
    if (res.ok) {
      const d = await res.json();
      setReports(d.reports ?? []);
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not load reports.");
    }
    setLoading(false);
  }

  async function loadAudit() {
    setLoading(true);
    const res = await fetch("/api/admin/audit");
    if (res.ok) {
      const d = await res.json();
      setLogs(d.logs ?? []);
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not load audit log.");
    }
    setLoading(false);
  }

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  useEffect(() => {
    if (tab === "users") loadUsers();
    if (tab === "jobs") loadJobs();
    if (tab === "reports") loadReports();
    if (tab === "audit") loadAudit();
  }, [tab]);

  async function setUserStatus(id: string, collegeVerificationStatus: string) {
    const res = await fetch(`/api/admin/users/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collegeVerificationStatus }),
    });
    if (res.ok) {
      toast.success("User updated.", { duration: 2200 });
      loadUsers();
      loadStats();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Update failed.");
    }
  }

  async function resolveReport(reportId: string, status: "RESOLVED" | "DISMISSED") {
    const res = await fetch("/api/admin/reports", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reportId, status }),
    });
    if (res.ok) {
      toast.success("Report updated.", { duration: 2200 });
      loadReports();
      loadStats();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not update report.");
    }
  }

  async function decideJob(jobId: string, status: "APPROVED" | "REJECTED") {
    const res = await fetch(`/api/admin/jobs/${jobId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success(status === "APPROVED" ? "Job approved." : "Job rejected.", { duration: 2200 });
      loadJobs();
      loadStats();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Update failed.");
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Admin dashboard
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Verify accounts, approve jobs, moderate reports, and review audit history.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {statsLoading ? (
          <>
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} className="h-24 rounded-2xl" />
            ))}
          </>
        ) : stats ? (
          <>
            <StatCard label="Students" value={stats.totalStudents} />
            <StatCard label="Alumni" value={stats.totalAlumni} />
            <StatCard label="Jobs live" value={stats.jobsPosted} />
            <StatCard label="Pending jobs" value={stats.pendingJobs} accent="amber" />
            <StatCard label="Open reports" value={stats.openReports} accent="rose" />
          </>
        ) : null}
      </div>

      <Card className="border-0 p-2 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
        <div className="flex flex-wrap gap-1 border-b border-zinc-100 dark:border-zinc-800">
          {(
            [
              ["users", "Users"],
              ["jobs", "Job approvals"],
              ["reports", "Reports"],
              ["audit", "Audit"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={
                tab === key
                  ? "rounded-t-xl bg-zinc-100 px-4 py-2.5 text-sm font-semibold text-zinc-900 dark:bg-zinc-800 dark:text-white"
                  : "rounded-t-xl px-4 py-2.5 text-sm text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
              }
            >
              {label}
            </button>
          ))}
        </div>
      </Card>

      {tab === "users" ? (
        <Card className="overflow-x-auto border-0 p-0 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          {loading ? (
            <p className="p-6 text-sm text-zinc-500">Loading…</p>
          ) : (
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr className="border-b border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-900/50">
                  <th className="py-3 pl-4 pr-2 font-medium">Email</th>
                  <th className="pr-2 font-medium">Role</th>
                  <th className="pr-2 font-medium">Status</th>
                  <th className="pr-4 font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-zinc-100 dark:border-zinc-800/80">
                    <td className="py-3 pl-4 pr-2">{u.email}</td>
                    <td className="pr-2">{u.role}</td>
                    <td className="pr-2">{u.collegeVerificationStatus}</td>
                    <td className="space-x-2 pr-4">
                      {u.collegeVerificationStatus === "PENDING" ? (
                        <button
                          type="button"
                          className="font-medium text-emerald-600 hover:underline dark:text-emerald-400"
                          onClick={() => setUserStatus(u.id, "ACTIVE")}
                        >
                          Approve
                        </button>
                      ) : null}
                      <button
                        type="button"
                        className="font-medium text-red-600 hover:underline dark:text-red-400"
                        onClick={() => setUserStatus(u.id, "SUSPENDED")}
                      >
                        Suspend
                      </button>
                      <button
                        type="button"
                        className="font-medium text-zinc-700 hover:underline dark:text-zinc-300"
                        onClick={() => setUserStatus(u.id, "ACTIVE")}
                      >
                        Activate
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      ) : null}

      {tab === "jobs" ? (
        <div className="space-y-4">
          {loading ? (
            <Skeleton className="h-40 w-full rounded-2xl" />
          ) : jobs.length === 0 ? (
            <Card className="border-dashed p-10 text-center text-sm text-zinc-500">
              No jobs awaiting approval.
            </Card>
          ) : (
            <ul className="space-y-4">
              {jobs.map((j) => (
                <li key={j.id}>
                  <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <p className="text-lg font-semibold text-zinc-900 dark:text-white">{j.title}</p>
                        <p className="text-sm text-zinc-500">{j.company}</p>
                        <p className="mt-2 text-xs text-zinc-400">
                          Submitted by {j.postedBy.name ?? j.postedBy.email} ·{" "}
                          {new Date(j.createdAt).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="primary" className="text-xs" onClick={() => decideJob(j.id, "APPROVED")}>
                          Approve
                        </Button>
                        <Button type="button" variant="secondary" className="text-xs" onClick={() => decideJob(j.id, "REJECTED")}>
                          Reject
                        </Button>
                      </div>
                    </div>
                    <p className="mt-4 line-clamp-4 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                      {j.description}
                    </p>
                  </Card>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}

      {tab === "reports" ? (
        <ul className="space-y-3">
          {loading ? (
            <Skeleton className="h-24 w-full rounded-2xl" />
          ) : null}
          {!loading &&
            reports.map((r) => (
              <li key={r.id}>
                <Card className="border-0 p-4 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
                  <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">{r.status}</p>
                  <p className="mt-1 text-sm text-zinc-800 dark:text-zinc-200">{r.reason}</p>
                  {r.status === "OPEN" ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="primary"
                        className="text-xs"
                        onClick={() => resolveReport(r.id, "RESOLVED")}
                      >
                        Resolve
                      </Button>
                      <Button
                        type="button"
                        variant="secondary"
                        className="text-xs"
                        onClick={() => resolveReport(r.id, "DISMISSED")}
                      >
                        Dismiss
                      </Button>
                    </div>
                  ) : null}
                </Card>
              </li>
            ))}
          {!loading && reports.length === 0 ? (
            <p className="text-sm text-zinc-500">No reports.</p>
          ) : null}
        </ul>
      ) : null}

      {tab === "audit" ? (
        <Card className="border-0 p-4 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          {loading ? (
            <p className="text-sm text-zinc-500">Loading…</p>
          ) : (
            <ul className="space-y-2 font-mono text-sm text-zinc-800 dark:text-zinc-200">
              {logs.map((l) => (
                <li key={l.id}>
                  {l.createdAt} · {l.action}
                </li>
              ))}
            </ul>
          )}
          {!loading && logs.length === 0 ? <p className="text-sm text-zinc-500">No entries.</p> : null}
        </Card>
      ) : null}
    </div>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: number;
  accent?: "amber" | "rose";
}) {
  const ring =
    accent === "amber"
      ? "ring-amber-200/90 dark:ring-amber-900/50"
      : accent === "rose"
        ? "ring-rose-200/90 dark:ring-rose-900/50"
        : "ring-zinc-200/80 dark:ring-zinc-800";
  return (
    <Card className={`border-0 p-4 shadow-md ring-1 ${ring}`}>
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold tabular-nums text-zinc-900 dark:text-white">{value}</p>
    </Card>
  );
}
