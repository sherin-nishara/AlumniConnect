import { type HTMLAttributes } from "react";

export function Card({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={`rounded-2xl border border-zinc-100/90 bg-white p-6 shadow-md shadow-zinc-900/5 ring-1 ring-zinc-200/70 dark:border-zinc-800 dark:bg-zinc-900 dark:shadow-none dark:ring-zinc-800 ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardTitle({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={`text-lg font-semibold text-zinc-900 dark:text-white ${className}`}
      {...props}
    >
      {children}
    </h2>
  );
}

export function CardDescription({
  className = "",
  children,
  ...props
}: HTMLAttributes<HTMLParagraphElement>) {
  return (
    <p className={`mt-1 text-sm text-zinc-600 dark:text-zinc-400 ${className}`} {...props}>
      {children}
    </p>
  );
}
