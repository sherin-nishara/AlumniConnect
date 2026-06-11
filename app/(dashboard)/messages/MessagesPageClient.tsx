"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type Thread = {
  user: { id: string; name: string | null; image: string | null; role: string };
  lastMessage: { body: string; createdAt: string; fromMe: boolean } | null;
};

type Msg = { id: string; body: string; createdAt: string; fromMe: boolean };

export function MessagesPageClient() {
  const searchParams = useSearchParams();
  const withParam = searchParams.get("with");

  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeId, setActiveId] = useState<string | null>(withParam);
  const [peerName, setPeerName] = useState<string | null>(null);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [msgLoading, setMsgLoading] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/messages");
      if (res.ok) {
        const d = await res.json();
        setThreads(d.threads ?? []);
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(typeof d.error === "string" ? d.error : "Could not load conversations.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadThread = useCallback(async (userId: string) => {
    setMsgLoading(true);
    try {
      const res = await fetch(`/api/messages/${userId}`);
      if (res.ok) {
        const d = await res.json();
        setPeerName(d.peer?.name ?? null);
        setMessages(d.messages ?? []);
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(typeof d.error === "string" ? d.error : "Could not load messages.");
        setActiveId(null);
      }
    } finally {
      setMsgLoading(false);
    }
  }, []);

  useEffect(() => {
    loadThreads();
  }, [loadThreads]);

  useEffect(() => {
    if (withParam) {
      setActiveId(withParam);
      loadThread(withParam);
    }
  }, [withParam, loadThread]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, activeId]);

  async function openThread(userId: string) {
    setActiveId(userId);
    window.history.replaceState(null, "", `/messages?with=${encodeURIComponent(userId)}`);
    await loadThread(userId);
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch("/api/messages", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ recipientId: activeId, body: draft.trim() }),
      });
      if (res.ok) {
        setDraft("");
        await loadThread(activeId);
        await loadThreads();
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(typeof d.error === "string" ? d.error : "Could not send.");
      }
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
            Messages
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Chat with people you are connected with.{" "}
            <Link href="/connections" className="font-medium text-sky-600 hover:underline dark:text-sky-400">
              Manage connections
            </Link>
          </p>
        </div>
      </div>

      <div className="flex min-h-[min(70vh,560px)] flex-col gap-4 lg:flex-row">
        <Card className="flex w-full flex-col border-0 p-0 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800 lg:w-80 lg:shrink-0">
          <div className="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-400">Conversations</p>
          </div>
          {loading ? (
            <div className="space-y-2 p-3">
              <Skeleton className="h-14 w-full" />
              <Skeleton className="h-14 w-full" />
            </div>
          ) : threads.length === 0 ? (
            <p className="p-4 text-sm text-zinc-500">
              No conversations yet. Accept a connection request to start messaging.
            </p>
          ) : (
            <ul className="max-h-[420px] flex-1 overflow-y-auto">
              {threads.map((t) => (
                <li key={t.user.id}>
                  <button
                    type="button"
                    onClick={() => openThread(t.user.id)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-zinc-50 dark:hover:bg-zinc-800/80 ${
                      activeId === t.user.id ? "bg-sky-50 dark:bg-sky-950/30" : ""
                    }`}
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-100 to-indigo-100 text-sm font-bold text-sky-800 dark:from-sky-900/50 dark:to-indigo-900/50 dark:text-sky-200">
                      {(t.user.name ?? "?").slice(0, 1).toUpperCase()}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-medium text-zinc-900 dark:text-white">
                        {t.user.name ?? "Member"}
                      </span>
                      {t.lastMessage ? (
                        <span className="line-clamp-2 text-xs text-zinc-500">
                          {t.lastMessage.fromMe ? "You: " : ""}
                          {t.lastMessage.body}
                        </span>
                      ) : (
                        <span className="text-xs text-zinc-400">No messages yet</span>
                      )}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="flex min-h-[320px] min-w-0 flex-1 flex-col border-0 p-0 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          {!activeId ? (
            <div className="flex flex-1 items-center justify-center p-8 text-center text-sm text-zinc-500">
              Select a conversation or open a connection from the network.
            </div>
          ) : (
            <>
              <div className="border-b border-zinc-100 px-4 py-3 dark:border-zinc-800">
                <p className="font-semibold text-zinc-900 dark:text-white">{peerName ?? "Chat"}</p>
              </div>
              <div className="flex flex-1 flex-col overflow-hidden">
                {msgLoading ? (
                  <div className="flex-1 space-y-2 p-4">
                    <Skeleton className="h-16 w-2/3" />
                    <Skeleton className="ml-auto h-16 w-2/3" />
                  </div>
                ) : (
                  <div className="flex-1 space-y-3 overflow-y-auto p-4">
                    {messages.map((m) => (
                      <div
                        key={m.id}
                        className={`flex ${m.fromMe ? "justify-end" : "justify-start"}`}
                      >
                        <div
                          className={`max-w-[85%] rounded-2xl px-4 py-2 text-sm shadow-sm ${
                            m.fromMe
                              ? "bg-sky-600 text-white"
                              : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100"
                          }`}
                        >
                          {m.body}
                          <p className={`mt-1 text-[10px] ${m.fromMe ? "text-sky-100" : "text-zinc-400"}`}>
                            {new Date(m.createdAt).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={bottomRef} />
                  </div>
                )}
                <form onSubmit={send} className="border-t border-zinc-100 p-3 dark:border-zinc-800">
                  <div className="flex gap-2">
                    <input
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Write a message…"
                      className="min-w-0 flex-1 rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
                    />
                    <Button type="submit" variant="primary" disabled={sending || !draft.trim()}>
                      Send
                    </Button>
                  </div>
                </form>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
