"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

type Profile = {
  headline: string | null;
  major: string | null;
  bio: string | null;
  graduationYear: number | null;
  employer: string | null;
  jobTitle: string | null;
  skills: string[];
  openToMentorship: boolean;
  yearsExperience: number | null;
} | null;

type Row = {
  id: string;
  name: string | null;
  role: string;
  profile: Profile;
};

type Props = {
  title?: string;
  description?: string;
  initialQuery?: string;
};

export function DirectoryExplorer({
  title = "Directory",
  description = "Search verified members and send connection requests when available.",
  initialQuery = "",
}: Props) {
  const [q, setQ] = useState(() => initialQuery);
  const [role, setRole] = useState("");
  const [major, setMajor] = useState("");
  const [users, setUsers] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [canConnect, setCanConnect] = useState(false);

  async function load(roleOverride?: string) {
    setLoading(true);
    const roleParam = roleOverride ?? role;
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (roleParam) params.set("role", roleParam);
    if (major.trim()) params.set("major", major.trim());
    const res = await fetch(`/api/users?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      setUsers(data.users ?? []);
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not load directory.");
    }
    setLoading(false);
  }

  useEffect(() => {
    async function loadMe() {
      const res = await fetch("/api/profile");
      if (res.ok) {
        const me = await res.json();
        setCanConnect(!!me?.capabilities?.canUseConnections);
      }
    }
    loadMe();
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- initial + Search / pills call load explicitly
  }, []);

  function selectRolePill(next: string) {
    setRole(next);
    void load(next);
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          {title}
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{description}</p>
      </div>

      <Card className="border-0 p-4 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
        <div className="flex flex-wrap gap-2 border-b border-zinc-100 pb-3 dark:border-zinc-800">
          {(
            [
              { value: "", label: "All" },
              { value: "STUDENT", label: "Students" },
              { value: "ALUMNI", label: "Alumni" },
            ] as const
          ).map((pill) => (
            <button
              key={pill.value || "all"}
              type="button"
              onClick={() => selectRolePill(pill.value)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                role === pill.value
                  ? "bg-sky-600 text-white shadow-sm dark:bg-sky-500"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <div className="min-w-0 flex-1 sm:min-w-[12rem]">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Search users
            </label>
            <input
              placeholder="Name, email, or headline"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm shadow-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-200/60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white dark:focus:border-sky-600"
            />
          </div>
          <div className="min-w-0 flex-1 sm:max-w-xs">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Major
            </label>
            <input
              placeholder="Filter by major"
              value={major}
              onChange={(e) => setMajor(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && load()}
              className="mt-1 w-full rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
          </div>
          <Button type="button" variant="primary" onClick={() => load()} className="w-full sm:w-auto">
            Search
          </Button>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-48 animate-pulse rounded-2xl bg-zinc-200/80 dark:bg-zinc-800/80"
            />
          ))}
        </div>
      ) : null}
      {!loading ? (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
          {users.map((u) => (
            <li key={u.id} className="min-w-0">
              <Card className="flex h-full flex-col border-0 p-4 shadow-md ring-1 ring-zinc-200/80 transition hover:shadow-lg dark:ring-zinc-800">
                <Link
                  href={`/profile/${u.id}`}
                  className="group flex min-w-0 flex-1 flex-col focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400/60"
                >
                  <div className="flex gap-3">
                    <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-full bg-gradient-to-br from-sky-100 to-indigo-100 ring-2 ring-white dark:from-sky-900/40 dark:to-indigo-900/40 dark:ring-zinc-900">
                      {u.name ? (
                        <span className="flex h-full w-full items-center justify-center text-sm font-bold text-sky-800 dark:text-sky-200">
                          {u.name.slice(0, 1).toUpperCase()}
                        </span>
                      ) : (
                        <span className="flex h-full w-full items-center justify-center text-xs text-zinc-500">?</span>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-zinc-900 group-hover:text-sky-700 dark:text-white dark:group-hover:text-sky-300">
                        {u.name ?? "Member"}
                      </p>
                      <p className="truncate text-xs text-zinc-500">
                        {u.profile?.headline ||
                          [u.role.toLowerCase(), u.profile?.major].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                  </div>
                  {(u.profile?.skills?.length ?? 0) > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1">
                      {(u.profile?.skills ?? []).slice(0, 4).map((s) => (
                        <span
                          key={s}
                          className="max-w-full truncate rounded-full border border-zinc-200 bg-zinc-50 px-2 py-0.5 text-[10px] text-zinc-600 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  ) : null}
                  <span className="mt-3 text-xs font-medium text-sky-600 dark:text-sky-400">
                    View profile →
                  </span>
                </Link>
                <div className="mt-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                  <ConnectButton
                    userId={u.id}
                    targetRole={u.role}
                    canConnect={canConnect}
                    onDone={() => load()}
                  />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : null}
      {!loading && users.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 bg-white/60 px-6 py-12 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900/40">
          No members match your filters.
        </p>
      ) : null}
    </div>
  );
}

function ConnectButton({
  userId,
  targetRole,
  canConnect,
  onDone,
}: {
  userId: string;
  targetRole: string;
  canConnect: boolean;
  onDone: () => void;
}) {
  const show = canConnect && targetRole !== "ADMIN";

  async function connect(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    const res = await fetch("/api/connections", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ toUserId: userId }),
    });
    if (res.ok) {
      toast.success("Connection request sent", { duration: 2600 });
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not send request.");
    }
    onDone();
  }

  if (!show) return null;

  return (
    <Button
      type="button"
      variant="secondary"
      className="w-full text-xs"
      onClick={connect}
    >
      Request connection
    </Button>
  );
}
