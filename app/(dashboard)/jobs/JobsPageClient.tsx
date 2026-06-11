"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

type JobRow = {
  id: string;
  title: string;
  company: string;
  description: string;
  skillsHint: string[];
  createdAt: string;
  postedBy: { id: string; name: string | null; image: string | null };
  myApplication?: { id: string; status: string } | null;
};

type MyPosted = {
  id: string;
  title: string;
  company: string;
  status: string;
  applicantCount: number;
  createdAt: string;
};

type ApplicationRow = {
  id: string;
  status: string;
  createdAt: string;
  job: { id: string; title: string; company: string; status: string; postedBy: { name: string | null } };
};

export function JobsPageClient() {
  const [role, setRole] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<JobRow[]>([]);
  const [myPosted, setMyPosted] = useState<MyPosted[]>([]);
  const [applications, setApplications] = useState<ApplicationRow[]>([]);
  const [expandedJob, setExpandedJob] = useState<string | null>(null);
  const [applicants, setApplicants] = useState<
    Record<string, { id: string; status: string; student: { name: string | null; email: string | null } }[]>
  >({});

  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("");
  const [description, setDescription] = useState("");
  const [skills, setSkills] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const meRes = await fetch("/api/profile");
      let meRole: string | null = null;
      if (meRes.ok) {
        const me = await meRes.json();
        meRole = me.role ?? null;
        setRole(meRole);
      }

      const [jobsRes, appRes] = await Promise.all([
        fetch("/api/jobs"),
        meRole === "STUDENT" ? fetch("/api/applications") : Promise.resolve(null as Response | null),
      ]);

      if (jobsRes.ok) {
        const d = await jobsRes.json();
        setJobs(d.jobs ?? []);
        setMyPosted(d.myPostedJobs ?? []);
      } else {
        const d = await jobsRes.json().catch(() => ({}));
        toast.error(typeof d.error === "string" ? d.error : "Could not load jobs.");
      }
      if (appRes && appRes.ok) {
        const d = await appRes.json();
        setApplications(d.applications ?? []);
      } else if (meRole !== "STUDENT") {
        setApplications([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function apply(jobId: string) {
    const res = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jobId }),
    });
    if (res.ok) {
      toast.success("Application submitted", { duration: 2400 });
      load();
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Could not apply.");
    }
  }

  async function postJob(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !company.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      const skillsHint = skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await fetch("/api/jobs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), company: company.trim(), description: description.trim(), skillsHint }),
      });
      if (res.ok) {
        setTitle("");
        setCompany("");
        setDescription("");
        setSkills("");
        toast.success("Job submitted for approval", { duration: 2800 });
        load();
      } else {
        const d = await res.json().catch(() => ({}));
        toast.error(typeof d.error === "string" ? d.error : "Could not post job.");
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function loadApplicants(jobId: string) {
    if (expandedJob === jobId) {
      setExpandedJob(null);
      return;
    }
    if (!applicants[jobId]) {
      const res = await fetch(`/api/jobs/${jobId}/applications`);
      if (res.ok) {
        const d = await res.json();
        setApplicants((prev) => ({ ...prev, [jobId]: d.applications ?? [] }));
      }
    }
    setExpandedJob(jobId);
  }

  async function setAppStatus(appId: string, status: "REVIEWED" | "ACCEPTED" | "REJECTED") {
    const res = await fetch(`/api/applications/${appId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      toast.success("Updated", { duration: 2000 });
      load();
      setApplicants({});
      setExpandedJob(null);
    } else {
      const d = await res.json().catch(() => ({}));
      toast.error(typeof d.error === "string" ? d.error : "Update failed.");
    }
  }

  if (loading && !role) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-40 w-full" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-white sm:text-3xl">
          Jobs
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          {role === "ALUMNI"
            ? "Post roles for students and track applicants after admin approval."
            : "Browse approved openings and track your applications."}
        </p>
      </div>

      {role === "ALUMNI" ? (
        <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
          <CardTitle className="text-base">Post a job</CardTitle>
          <CardDescription className="mt-1">Submissions are reviewed by an administrator.</CardDescription>
          <form onSubmit={postJob} className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-1">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Title</label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div className="sm:col-span-1">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Company</label>
              <input
                required
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Description</label>
              <textarea
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={5}
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
                Skills (comma-separated)
              </label>
              <input
                value={skills}
                onChange={(e) => setSkills(e.target.value)}
                placeholder="e.g. React, SQL"
                className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950 dark:text-white"
              />
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Button type="submit" variant="primary" disabled={submitting}>
                {submitting ? "Submitting…" : "Submit for approval"}
              </Button>
            </div>
          </form>
        </Card>
      ) : null}

      {role === "ALUMNI" && myPosted.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Your listings</h2>
          <ul className="space-y-3">
            {myPosted.map((j) => (
              <li key={j.id}>
                <Card className="border-0 p-4 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-medium text-zinc-900 dark:text-white">{j.title}</p>
                      <p className="text-sm text-zinc-500">{j.company}</p>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        j.status === "APPROVED"
                          ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200"
                          : j.status === "PENDING_APPROVAL"
                            ? "bg-amber-100 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200"
                            : "bg-zinc-200 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200"
                      }`}
                    >
                      {j.status.replace("_", " ")}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-zinc-500">
                    {j.applicantCount} applicant{j.applicantCount === 1 ? "" : "s"} ·{" "}
                    {new Date(j.createdAt).toLocaleDateString()}
                  </p>
                  {j.status === "APPROVED" ? (
                    <div className="mt-3">
                      <button
                        type="button"
                        onClick={() => loadApplicants(j.id)}
                        className="text-sm font-medium text-sky-600 hover:underline dark:text-sky-400"
                      >
                        {expandedJob === j.id ? "Hide applicants" : "View applicants"}
                      </button>
                      {expandedJob === j.id && applicants[j.id] ? (
                        <ul className="mt-3 space-y-2 border-t border-zinc-100 pt-3 dark:border-zinc-800">
                          {applicants[j.id].length === 0 ? (
                            <li className="text-sm text-zinc-500">No applicants yet.</li>
                          ) : (
                            applicants[j.id].map((a) => (
                              <li
                                key={a.id}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-zinc-50 px-3 py-2 dark:bg-zinc-900/80"
                              >
                                <span className="text-sm">
                                  {a.student.name ?? a.student.email ?? "Student"}
                                </span>
                                <span className="text-xs text-zinc-500">{a.status}</span>
                                <div className="flex gap-1">
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    className="text-xs"
                                    onClick={() => setAppStatus(a.id, "REVIEWED")}
                                  >
                                    Reviewed
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="primary"
                                    className="text-xs"
                                    onClick={() => setAppStatus(a.id, "ACCEPTED")}
                                  >
                                    Accept
                                  </Button>
                                  <Button
                                    type="button"
                                    variant="secondary"
                                    className="text-xs"
                                    onClick={() => setAppStatus(a.id, "REJECTED")}
                                  >
                                    Reject
                                  </Button>
                                </div>
                              </li>
                            ))
                          )}
                        </ul>
                      ) : null}
                    </div>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {role === "STUDENT" && applications.length > 0 ? (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">Your applications</h2>
          <ul className="space-y-2">
            {applications.map((a) => (
              <li key={a.id}>
                <Card className="border-0 p-4 shadow-sm ring-1 ring-zinc-200/80 dark:ring-zinc-800">
                  <p className="font-medium text-zinc-900 dark:text-white">{a.job.title}</p>
                  <p className="text-sm text-zinc-500">
                    {a.job.company} · {a.job.postedBy.name ?? "Alumni"}
                  </p>
                  <p className="mt-2 text-xs font-medium uppercase tracking-wide text-zinc-400">
                    {a.status}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-white">
          {role === "STUDENT" ? "Open roles" : "Approved listings"}
        </h2>
        {loading ? (
          <Skeleton className="h-32 w-full" />
        ) : jobs.length === 0 ? (
          <Card className="border-dashed p-10 text-center text-sm text-zinc-500">
            No approved jobs yet. Check back soon.
          </Card>
        ) : (
          <ul className="space-y-4">
            {jobs.map((j) => (
              <li key={j.id}>
                <Card className="border-0 p-5 shadow-md ring-1 ring-zinc-200/80 dark:ring-zinc-800">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-lg font-semibold text-zinc-900 dark:text-white">{j.title}</p>
                      <p className="text-sm text-zinc-500">{j.company}</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        Posted by {j.postedBy.name ?? "Alumni"} · {new Date(j.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    {role === "STUDENT" ? (
                      j.myApplication ? (
                        <span className="rounded-full bg-zinc-100 px-3 py-1 text-xs font-medium text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300">
                          Applied · {j.myApplication.status}
                        </span>
                      ) : (
                        <Button type="button" variant="primary" className="shrink-0" onClick={() => apply(j.id)}>
                          Apply
                        </Button>
                      )
                    ) : null}
                  </div>
                  <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                    {j.description}
                  </p>
                  {j.skillsHint?.length ? (
                    <p className="mt-3 text-xs text-zinc-500">
                      Skills: {j.skillsHint.join(" · ")}
                    </p>
                  ) : null}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
