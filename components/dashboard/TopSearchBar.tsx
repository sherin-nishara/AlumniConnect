"use client";

import { useRouter } from "next/navigation";
import { useCallback, useState } from "react";

export function TopSearchBar({ placeholder = "Search people, majors, skills…" }: { placeholder?: string }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  const submit = useCallback(() => {
    const trimmed = q.trim();
    if (!trimmed) {
      router.push("/network");
      return;
    }
    router.push(`/network?q=${encodeURIComponent(trimmed)}`);
  }, [q, router]);

  return (
    <form
      className="relative mx-auto hidden max-w-xl flex-1 md:block"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400">
        <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3-3" strokeLinecap="round" />
        </svg>
      </span>
      <input
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-full border border-zinc-200 bg-zinc-50 py-2 pl-9 pr-4 text-sm text-zinc-900 shadow-inner outline-none ring-0 transition placeholder:text-zinc-400 focus:border-sky-300 focus:bg-white focus:ring-2 focus:ring-sky-200/60 dark:border-zinc-700 dark:bg-zinc-900 dark:text-white dark:focus:border-sky-600 dark:focus:ring-sky-900/40"
        aria-label="Search directory"
      />
    </form>
  );
}
