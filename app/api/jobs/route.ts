import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";

const createSchema = z.object({
  title: z.string().min(1).max(200),
  company: z.string().min(1).max(200),
  description: z.string().min(1).max(12000),
  skillsHint: z.array(z.string().max(80)).max(30).optional(),
});

export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role === "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (su.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const approved = await prisma.job.findMany({
    where: { status: "APPROVED" },
    orderBy: { createdAt: "desc" },
    take: 80,
    include: {
      postedBy: { select: { id: true, name: true, image: true } },
      ...(su.role === "STUDENT"
        ? {
            applications: {
              where: { studentId: su.id },
              take: 1,
              select: { id: true, status: true },
            },
          }
        : {}),
    },
  });

  const myPostedJobs =
    su.role === "ALUMNI"
      ? (
          await prisma.job.findMany({
            where: { postedById: su.id },
            orderBy: { createdAt: "desc" },
            take: 40,
            include: {
              _count: { select: { applications: true } },
            },
          })
        ).map((j) => ({
          id: j.id,
          title: j.title,
          company: j.company,
          status: j.status,
          applicantCount: j._count.applications,
          createdAt: j.createdAt,
        }))
      : [];

  return NextResponse.json({
    jobs: approved.map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company,
      description: j.description,
      skillsHint: j.skillsHint,
      createdAt: j.createdAt,
      postedBy: j.postedBy,
      myApplication:
        su.role === "STUDENT" && "applications" in j && j.applications[0]
          ? { id: j.applications[0].id, status: j.applications[0].status }
          : null,
    })),
    myPostedJobs,
  });
}

export async function POST(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role !== "ALUMNI") {
    return NextResponse.json({ error: "Only alumni can post jobs." }, { status: 403 });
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
  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const job = await prisma.job.create({
    data: {
      title: parsed.data.title,
      company: parsed.data.company,
      description: parsed.data.description,
      skillsHint: parsed.data.skillsHint ?? [],
      postedById: su.id,
      status: "PENDING_APPROVAL",
    },
  });

  return NextResponse.json({
    job: {
      id: job.id,
      title: job.title,
      company: job.company,
      status: job.status,
      createdAt: job.createdAt,
    },
  });
}
