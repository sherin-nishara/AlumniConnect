import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";
export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role !== "ALUMNI") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { id: jobId } = await ctx.params;

  const job = await prisma.job.findUnique({
    where: { id: jobId },
    select: { postedById: true, title: true },
  });
  if (!job || job.postedById !== su.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const rows = await prisma.jobApplication.findMany({
    where: { jobId },
    orderBy: { createdAt: "desc" },
    include: {
      student: {
        select: { id: true, name: true, email: true, image: true, profile: true },
      },
    },
  });

  return NextResponse.json({
    applications: rows.map((a) => ({
      id: a.id,
      status: a.status,
      note: a.note,
      createdAt: a.createdAt,
      student: a.student,
    })),
  });
}
