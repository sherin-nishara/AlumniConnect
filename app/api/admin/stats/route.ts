import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";

export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "admin:users")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const [totalStudents, totalAlumni, jobsPosted, pendingJobs, openReports] =
    await Promise.all([
      prisma.user.count({ where: { role: "STUDENT" } }),
      prisma.user.count({ where: { role: "ALUMNI" } }),
      prisma.job.count({ where: { status: "APPROVED" } }),
      prisma.job.count({ where: { status: "PENDING_APPROVAL" } }),
      prisma.report.count({ where: { status: "OPEN" } }),
    ]);

  return NextResponse.json({
    totalStudents,
    totalAlumni,
    jobsPosted,
    pendingJobs,
    openReports,
  });
}
