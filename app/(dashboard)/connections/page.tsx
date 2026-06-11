"use client";

import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type U = {
  id: string;
  name: string | null;
  role: string;
  profile: { headline: string | null } | null;
};

type Conn = {
  id: string;
  status: string;
  fromUser: U;
  toUser: U;
};

export default function ConnectionsPage() {
  const [list, setList] = useState<Conn[]>([]);
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/connections");
    if (res.ok) {
      const data = await res.json();
      setList(data.connections ?? []);
    }
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function respond(id: string, status: "ACCEPTED" | "REJECTED") {
    await fetch(`/api/connections/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Connections
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Accept incoming requests to unlock messaging. Students request alumni; alumni may request students.
        </p>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full rounded-2xl" />
          <Skeleton className="h-28 w-full rounded-2xl" />
        </div>
      ) : list.length === 0 ? (
        <Card className="border-dashed p-12 text-center text-sm text-zinc-500">
          No connection activity yet. Use{" "}
          <a href="/network" className="font-medium text-sky-600 hover:underline dark:text-sky-400">
            Network
          </a>{" "}
          to find people.
        </Card>
      ) : (
        <ul className="space-y-4">
          {list.map((c) => (
            <li key={c.id}>
              <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
                <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">{c.status}</p>
                <p className="mt-2 text-sm text-zinc-800 dark:text-zinc-200">
                  <span className="font-semibold text-zinc-900 dark:text-white">{c.fromUser.name}</span>
                  <span className="text-zinc-400"> → </span>
                  <span className="font-semibold text-zinc-900 dark:text-white">{c.toUser.name}</span>
                </p>
                {c.status === "PENDING" ? (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button type="button" variant="primary" className="text-sm" onClick={() => respond(c.id, "ACCEPTED")}>
                      Accept
                    </Button>
                    <Button type="button" variant="secondary" className="text-sm" onClick={() => respond(c.id, "REJECTED")}>
                      Decline
                    </Button>
                  </div>
                ) : null}
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
