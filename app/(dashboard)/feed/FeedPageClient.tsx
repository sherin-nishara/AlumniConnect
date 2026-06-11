"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Author = { id: string; name: string | null; image: string | null; role: string };

type Post = {
  id: string;
  content: string;
  createdAt: string;
  author: Author;
  likeCount: number;
  likedByMe: boolean;
};

export function FeedPageClient() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [role, setRole] = useState<string | null>(null);
  const [canPost, setCanPost] = useState(false);
  const [draft, setDraft] = useState("");
  const [posting, setPosting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [postsRes, meRes] = await Promise.all([
        fetch("/api/posts"),
        fetch("/api/profile"),
      ]);
      if (postsRes.ok) {
        const d = await postsRes.json();
        setPosts(d.posts ?? []);
      } else {
        const d = await postsRes.json().catch(() => ({}));
        toast.error(typeof d.error === "string" ? d.error : "Could not load feed.");
      }
      if (meRes.ok) {
        const me = await meRes.json();
        setRole(me.role ?? null);
        setCanPost(me.role === "ALUMNI" && me.collegeVerificationStatus === "ACTIVE");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function toggleLike(postId: string) {
    const res = await fetch(`/api/posts/${postId}/like`, { method: "POST" });
    if (!res.ok) return;
    const d = await res.json();
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, likedByMe: d.liked, likeCount: d.likeCount ?? p.likeCount }
          : p,
      ),
    );
  }

  async function publish(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setPosting(true);
    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft.trim() }),
      });
      if (res.ok) {
        setDraft("");
        await load();
        toast.success("Posted", { duration: 2000 });
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(typeof d.error === "string" ? d.error : "Could not post.");
      }
    } finally {
      setPosting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Feed
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Updates and advice from verified alumni.
        </p>
      </div>

      {canPost ? (
        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">Share something</CardTitle>
          <CardDescription className="mt-1">Posts are visible to students after you publish.</CardDescription>
          <form onSubmit={publish} className="mt-4 space-y-3">
            <textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              rows={3}
              placeholder="What's on your mind?"
              className="w-full resize-none rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm shadow-inner outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-200/60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
            />
            <div className="flex justify-end">
              <Button type="submit" variant="primary" disabled={posting || !draft.trim()}>
                {posting ? "Posting…" : "Post"}
              </Button>
            </div>
          </form>
        </Card>
      ) : role === "STUDENT" ? (
        <Card className="border-0 border-sky-100 bg-sky-50/50 p-4 text-sm text-sky-900 dark:border-sky-900/40 dark:bg-sky-950/30 dark:text-sky-100">
          You’re viewing posts from alumni. React with likes and explore the network to connect.
        </Card>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <Card key={i} className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="mt-4 h-24 w-full" />
            </Card>
          ))}
        </div>
      ) : posts.length === 0 ? (
        <Card className="border-0 border-dashed border-zinc-300 p-12 text-center shadow-none dark:border-zinc-700">
          <p className="text-sm text-zinc-500">No posts yet. Alumni posts will appear here.</p>
        </Card>
      ) : (
        <ul className="space-y-4">
          {posts.map((p) => (
            <li key={p.id}>
              <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 transition hover:shadow-lg dark:ring-zinc-800">
                <div className="flex items-start gap-3">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-indigo-100 text-sm font-bold text-sky-800 dark:from-sky-900/50 dark:to-indigo-900/50 dark:text-sky-200">
                    {(p.author.name ?? "?").slice(0, 1).toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <p className="font-semibold text-zinc-900 dark:text-white">
                        {p.author.name ?? "Alumni"}
                      </p>
                      <time className="text-xs text-zinc-400" dateTime={p.createdAt}>
                        {new Date(p.createdAt).toLocaleString()}
                      </time>
                    </div>
                    <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-zinc-800 dark:text-zinc-200">
                      {p.content}
                    </p>
                    <div className="mt-4 flex items-center gap-4 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                      <button
                        type="button"
                        onClick={() => toggleLike(p.id)}
                        className={`inline-flex items-center gap-1.5 text-sm font-medium transition hover:opacity-90 ${
                          p.likedByMe ? "text-rose-600" : "text-zinc-500"
                        }`}
                      >
                        <span className="text-base">{p.likedByMe ? "♥" : "♡"}</span>
                        {p.likeCount}
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
