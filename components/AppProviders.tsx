"use client";

import { Toaster } from "sonner";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <Toaster
        position="top-right"
        richColors
        closeButton
        duration={2800}
        toastOptions={{
          classNames: {
            toast:
              "shadow-lg border border-zinc-200 bg-white text-zinc-900 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100",
            description: "text-zinc-600 dark:text-zinc-400",
            success: "border-emerald-200 dark:border-emerald-800",
            error: "border-red-200 dark:border-red-900",
            info: "border-sky-200 dark:border-sky-900",
          },
        }}
      />
    </>
  );
}
