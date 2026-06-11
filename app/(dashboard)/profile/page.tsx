"use client";

import { useEffect, useState } from "react";

function formatProfileSaveError(data: unknown): string {
  if (!data || typeof data !== "object") {
    return "Could not save profile. Try again.";
  }
  const d = data as { error?: unknown; issues?: { fieldErrors?: Record<string, string[]>; formErrors?: string[] } };
  if (typeof d.error === "string") return d.error;
  const fe = d.issues?.fieldErrors;
  if (fe && typeof fe === "object") {
    const lines = Object.entries(fe).flatMap(([key, msgs]) =>
      (msgs ?? []).map((m) => `${key}: ${m}`),
    );
    if (lines.length > 0) return lines.join(" · ");
  }
  const form = d.issues?.formErrors;
  if (form?.length) return form.join(" · ");
  return "Could not save profile. Check fields and try again.";
}
import { toast } from "sonner";
import { getRoleDisplayLabel } from "@/lib/profile-rbac";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { Role } from "@prisma/client";

type Profile = {
  id?: string;
  headline: string | null;
  bio: string | null;
  graduationYear: number | null;
  major: string | null;
  employer?: string | null;
  jobTitle?: string | null;
  skills?: string[];
  openToMentorship?: boolean;
  yearsExperience?: number | null;
  resumeUrl?: string | null;
};

type Me = {
  email: string;
  name: string | null;
  image: string | null;
  role: Role;
  collegeVerificationStatus: string;
  capabilities: { canUseConnections: boolean };
  profile: Profile | null;
};

export default function ProfilePage() {
  const [me, setMe] = useState<Me | null>(null);
  const [loading, setLoading] = useState(true);

  async function load() {
    const res = await fetch("/api/profile");
    if (res.ok) setMe(await res.json());
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const role = me?.role;
    if (!role) return;

    const body: Record<string, unknown> = {
      name: fd.get("name") as string,
      headline: (fd.get("headline") as string) || null,
      bio: (fd.get("bio") as string) || null,
      graduationYear: fd.get("graduationYear")
        ? parseInt(String(fd.get("graduationYear")), 10)
        : null,
      major: (fd.get("major") as string) || null,
    };

    if (role !== "ADMIN") {
      body.image = ((fd.get("image") as string) || null) as string | null;
    }

    if (role === "STUDENT" || role === "ALUMNI") {
      const skillsRaw = (fd.get("skills") as string) ?? "";
      const skills = skillsRaw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      body.skills = skills;
    }

    if (role === "ALUMNI") {
      body.employer = (fd.get("employer") as string) || null;
      body.jobTitle = (fd.get("jobTitle") as string) || null;
      body.openToMentorship = fd.get("openToMentorship") === "on";
      body.yearsExperience = fd.get("yearsExperience")
        ? parseInt(String(fd.get("yearsExperience")), 10)
        : null;
    }

    if (role === "STUDENT" || role === "ALUMNI") {
      const r = (fd.get("resumeUrl") as string)?.trim();
      body.resumeUrl = r ? r : null;
    }

    const res = await fetch("/api/profile", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });

    if (res.ok) {
      setMe(await res.json());
      toast.success("Profile updated successfully", { duration: 2600 });
    } else {
      const data = await res.json().catch(() => ({}));
      const msg = formatProfileSaveError(data);
      toast.error(msg);
    }
  }

  if (loading) return <p className="text-zinc-500">Loading…</p>;
  if (!me) return <p className="text-red-600">Could not load profile.</p>;

  const p = me.profile;
  const roleLabel = getRoleDisplayLabel(me.role);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-zinc-900 dark:text-white">Your profile</h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {me.email} · {roleLabel}
        </p>
      </div>

      <form onSubmit={save} className="space-y-6">
        <Card className="p-5">
          <CardTitle>Account</CardTitle>
          <CardDescription>How you appear across the platform.</CardDescription>
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Display name
              </label>
              <input
                name="name"
                required
                defaultValue={me.name ?? ""}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            {me.role !== "ADMIN" ? (
              <div>
                <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Photo URL
                </label>
                <input
                  name="image"
                  type="text"
                  inputMode="url"
                  autoComplete="url"
                  defaultValue={me.image ?? ""}
                  placeholder="https://…"
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
                />
              </div>
            ) : null}
          </div>
        </Card>

        <Card className="p-5">
          <CardTitle>About</CardTitle>
          <CardDescription>Headline and bio.</CardDescription>
          <div className="mt-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Headline
              </label>
              <input
                name="headline"
                defaultValue={p?.headline ?? ""}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Bio
              </label>
              <textarea
                name="bio"
                rows={4}
                defaultValue={p?.bio ?? ""}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
              />
            </div>
          </div>
        </Card>

        <Card className="p-5">
          <CardTitle>Academic</CardTitle>
          <CardDescription>Program context for discovery.</CardDescription>
          <div className="mt-4 grid gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Graduation year
              </label>
              <input
                name="graduationYear"
                type="number"
                defaultValue={p?.graduationYear ?? ""}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Major
              </label>
              <input
                name="major"
                defaultValue={p?.major ?? ""}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
              />
            </div>
          </div>
        </Card>

        {me.role === "STUDENT" || me.role === "ALUMNI" ? (
          <Card className="p-5">
            <CardTitle>Skills</CardTitle>
            <CardDescription>Comma-separated list.</CardDescription>
            <div className="mt-4">
              <input
                name="skills"
                defaultValue={(p?.skills ?? []).join(", ")}
                placeholder="e.g. TypeScript, UX research"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div className="mt-4">
              <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                Resume URL
              </label>
              <input
                name="resumeUrl"
                type="text"
                inputMode="url"
                defaultValue={p?.resumeUrl ?? ""}
                placeholder="https://… (link to PDF or portfolio)"
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
              />
            </div>
          </Card>
        ) : null}

        {me.role === "ALUMNI" ? (
          <Card className="p-5">
            <CardTitle>Professional</CardTitle>
            <CardDescription>Career and mentorship visibility.</CardDescription>
            <div className="mt-4 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    Employer
                  </label>
                  <input
                    name="employer"
                    defaultValue={p?.employer ?? ""}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                    Job title
                  </label>
                  <input
                    name="jobTitle"
                    defaultValue={p?.jobTitle ?? ""}
                    className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-zinc-800 dark:text-zinc-200">
                  Years experience
                </label>
                <input
                  name="yearsExperience"
                  type="number"
                  defaultValue={p?.yearsExperience ?? ""}
                  className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 dark:border-zinc-600 dark:bg-zinc-950 dark:text-white"
                />
              </div>
              <label className="flex items-center gap-2 text-sm text-zinc-800 dark:text-zinc-200">
                <input
                  type="checkbox"
                  name="openToMentorship"
                  defaultChecked={p?.openToMentorship ?? false}
                />
                Open to mentorship
              </label>
            </div>
          </Card>
        ) : null}

        <Button type="submit" variant="primary">
          Save profile
        </Button>
      </form>
    </div>
  );
}
