"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { getRoleDisplayLabel } from "@/lib/profile-rbac";
import type { PublicDirectoryProfile } from "@/lib/profile-rbac";

type ApiUser = {
  id: string;
  name: string | null;
  image: string | null;
  role: string;
  profile: PublicDirectoryProfile | null;
  resumeUrl: string | null;
  postCount: number;
  connectionCount: number;
  connectionWithViewer: { id: string; status: string } | null;
  viewerCanConnect: boolean;
};

export function PublicProfileClient({ userId }: { userId: string }) {
  const [data, setData] = useState<ApiUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/users/${userId}`);
    if (res.ok) {
      setData(await res.json());
    } else {
      const d = await res.json().catch(() => ({}));
      setError(typeof d.error === "string" ? d.error : "Could not load profile.");
      setData(null);
    }
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    load();
  }, [load]);

  async function connect() {
    const res = await fetch("/api/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toUserId: userId }),
    });
    if (res.ok) {
      toast.success("Connection request sent", { duration: 2600 });
      load();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not connect.");
    }
  }

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
        <div className="h-32 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
      </div>
    );
  }

  if (error || !data) {
    return (
      <Card className="border-0 p-8 text-center shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
        <p className="text-sm text-red-600 dark:text-red-400">{error ?? "Not found."}</p>
        <Link href="/network" className="mt-4 inline-block text-sm font-medium text-sky-600 dark:text-sky-400">
          Back to network
        </Link>
      </Card>
    );
  }

  const p = data.profile;
  const roleLabel = getRoleDisplayLabel(data.role as "STUDENT" | "ALUMNI" | "ADMIN");
  const subtitle =
    p?.headline ||
    [roleLabel, p?.major].filter(Boolean).join(" · ") ||
    roleLabel;

  return (
    <div className="space-y-6">
      <div className="overflow-hidden rounded-2xl border-0 bg-white shadow-md ring-1 ring-zinc-200/80 dark:bg-zinc-900 dark:ring-zinc-800">
        <div className="h-28 bg-gradient-to-br from-zinc-200 via-zinc-100 to-sky-100 dark:from-zinc-800 dark:via-zinc-900 dark:to-sky-950/50 sm:h-36" />
        <div className="relative px-4 pb-6 pt-0 sm:px-6">
          <div className="-mt-14 flex flex-col gap-4 sm:-mt-16 sm:flex-row sm:items-end sm:gap-6">
            <div className="relative h-24 w-24 shrink-0 overflow-hidden rounded-2xl border-4 border-white bg-zinc-100 shadow-md dark:border-zinc-900 dark:bg-zinc-800 sm:h-28 sm:w-28">
              {data.image ? (
                // eslint-disable-next-line @next/next/no-img-element -- external URL
                <img src={data.image} alt="" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-2xl font-bold text-zinc-500">
                  {(data.name ?? "?").slice(0, 1).toUpperCase()}
                </span>
              )}
            </div>
            <div className="min-w-0 flex-1 pb-1">
              <h1 className="text-2xl font-bold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
                {data.name ?? "Member"}
              </h1>
              <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>
              <div className="mt-4 flex flex-wrap gap-4 text-sm text-zinc-500">
                <span>
                  <strong className="font-semibold text-zinc-800 dark:text-zinc-200">{data.postCount}</strong>{" "}
                  posts
                </span>
                <span>
                  <strong className="font-semibold text-zinc-800 dark:text-zinc-200">
                    {data.connectionCount}
                  </strong>{" "}
                  connections
                </span>
              </div>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.connectionWithViewer?.status === "ACCEPTED" ? (
                  <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200">
                    Connected
                  </span>
                ) : data.connectionWithViewer?.status === "PENDING" ? (
                  <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                    Request pending
                  </span>
                ) : data.viewerCanConnect ? (
                  <Button type="button" variant="primary" className="text-sm" onClick={() => connect()}>
                    Connect
                  </Button>
                ) : null}
                <Link href="/network">
                  <Button type="button" variant="secondary" className="text-sm">
                    Back to network
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {p?.bio ? (
        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">About</CardTitle>
          <CardDescription className="mt-1">Bio</CardDescription>
          <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
            {p.bio}
          </p>
        </Card>
      ) : null}

      {(p?.skills?.length ?? 0) > 0 ? (
        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">Skills</CardTitle>
          <div className="mt-3 flex flex-wrap gap-2">
            {(p?.skills ?? []).map((s) => (
              <span
                key={s}
                className="rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs text-zinc-700 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
              >
                {s}
              </span>
            ))}
          </div>
        </Card>
      ) : null}

      <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
        <CardTitle className="text-base">Academic</CardTitle>
        <dl className="mt-3 space-y-2 text-sm">
          {p?.major ? (
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Major</dt>
              <dd className="text-right font-medium text-zinc-900 dark:text-white">{p.major}</dd>
            </div>
          ) : null}
          {p?.graduationYear != null ? (
            <div className="flex justify-between gap-4">
              <dt className="text-zinc-500">Graduation</dt>
              <dd className="text-right font-medium text-zinc-900 dark:text-white">{p.graduationYear}</dd>
            </div>
          ) : null}
          {!p?.major && p?.graduationYear == null ? (
            <p className="text-sm text-zinc-500">No academic details yet.</p>
          ) : null}
        </dl>
      </Card>

      {data.role === "ALUMNI" && (p?.employer || p?.jobTitle) ? (
        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">Professional</CardTitle>
          <dl className="mt-3 space-y-2 text-sm">
            {p?.employer ? (
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Employer</dt>
                <dd className="text-right font-medium text-zinc-900 dark:text-white">{p.employer}</dd>
              </div>
            ) : null}
            {p?.jobTitle ? (
              <div className="flex justify-between gap-4">
                <dt className="text-zinc-500">Title</dt>
                <dd className="text-right font-medium text-zinc-900 dark:text-white">{p.jobTitle}</dd>
              </div>
            ) : null}
            {p?.openToMentorship ? (
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Open to mentorship</p>
            ) : null}
          </dl>
        </Card>
      ) : null}

      {data.resumeUrl ? (
        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">Resume</CardTitle>
          <a
            href={data.resumeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 inline-block text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
          >
            Open resume link
          </a>
        </Card>
      ) : null}
    </div>
  );
}
