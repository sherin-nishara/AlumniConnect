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

  const jobs = await prisma.job.findMany({
    where: { status: "PENDING_APPROVAL" },
    orderBy: { createdAt: "asc" },
    take: 100,
    include: {
      postedBy: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({
    jobs: jobs.map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company,
      description: j.description,
      createdAt: j.createdAt,
      postedBy: j.postedBy,
    })),
  });
}
