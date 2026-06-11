import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";
import { createNotification } from "@/lib/notify";

export const runtime = "nodejs";

const postSchema = z.object({
  jobId: z.string().min(1),
  note: z.string().max(4000).optional().nullable(),
});

export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role !== "STUDENT") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (su.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rows = await prisma.jobApplication.findMany({
    where: { studentId: su.id },
    orderBy: { createdAt: "desc" },
    include: {
      job: {
        select: {
          id: true,
          title: true,
          company: true,
          status: true,
          postedBy: { select: { name: true } },
        },
      },
    },
  });

  return NextResponse.json({
    applications: rows.map((a) => ({
      id: a.id,
      status: a.status,
      note: a.note,
      createdAt: a.createdAt,
      job: a.job,
    })),
  });
}

export async function POST(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role !== "STUDENT") {
    return NextResponse.json({ error: "Only students can apply." }, { status: 403 });
  }
  if (su.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const job = await prisma.job.findUnique({
    where: { id: parsed.data.jobId },
    include: { postedBy: { select: { id: true, name: true, email: true } } },
  });
  if (!job || job.status !== "APPROVED") {
    return NextResponse.json({ error: "Job is not open for applications." }, { status: 400 });
  }

  try {
    const app = await prisma.jobApplication.create({
      data: {
        jobId: job.id,
        studentId: su.id,
        note: parsed.data.note ?? null,
      },
    });

    const student = await prisma.user.findUnique({
      where: { id: su.id },
      select: { name: true, email: true },
    });
    const label = student?.name?.trim() || student?.email || "A student";

    await createNotification({
      userId: job.postedById,
      type: "JOB_APPLICATION",
      title: "New job application",
      body: `${label} applied to ${job.title}.`,
      metadata: { applicationId: app.id, jobId: job.id },
    });

    return NextResponse.json({ id: app.id, status: app.status });
  } catch {
    return NextResponse.json(
      { error: "You may have already applied to this job." },
      { status: 409 },
    );
  }
}
