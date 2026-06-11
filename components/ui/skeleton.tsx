import type { HTMLAttributes } from "react";

export function Skeleton({ className = "", ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`animate-pulse rounded-xl bg-zinc-200/90 dark:bg-zinc-800/90 ${className}`}
      {...props}
    />
  );
}
