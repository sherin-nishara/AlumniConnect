import Link from "next/link";

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 bg-zinc-50 px-4 dark:bg-zinc-950">
      <div className="max-w-lg text-center">
        <h1 className="text-3xl font-semibold text-zinc-900 dark:text-white">
          Campus Connect
        </h1>
        <p className="mt-3 text-zinc-600 dark:text-zinc-400">
          A college-scoped network linking students and alumni: profiles, discovery,
          and connection requests — with admin verification for your community.
        </p>
      </div>
      <div className="flex gap-4">
        <Link
          href="/login"
          className="rounded-md bg-zinc-900 px-5 py-2.5 text-white dark:bg-white dark:text-zinc-900"
        >
          Sign in
        </Link>
        <Link
          href="/register"
          className="rounded-md border border-zinc-300 px-5 py-2.5 dark:border-zinc-600"
        >
          Register
        </Link>
      </div>
    </div>
  );
}