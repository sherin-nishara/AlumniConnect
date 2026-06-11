import { Suspense } from "react";
import { MessagesPageClient } from "./MessagesPageClient";

function Fallback() {
  return (
    <div className="space-y-4 p-2">
      <div className="h-10 w-48 animate-pulse rounded-xl bg-zinc-200 dark:bg-zinc-800" />
      <div className="h-64 animate-pulse rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
    </div>
  );
}

export default function MessagesPage() {
  return (
    <Suspense fallback={<Fallback />}>
      <MessagesPageClient />
    </Suspense>
  );
}
