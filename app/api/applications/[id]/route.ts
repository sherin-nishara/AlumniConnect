import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";
import { createNotification } from "@/lib/notify";

export const runtime = "nodejs";

const patchSchema = z.object({
  status: z.enum(["PENDING", "REVIEWED", "ACCEPTED", "REJECTED"]),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role !== "ALUMNI") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = patchSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const row = await prisma.jobApplication.findUnique({
    where: { id },
    include: {
      job: { select: { postedById: true, title: true } },
      student: { select: { id: true } },
    },
  });
  if (!row || row.job.postedById !== su.id) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const updated = await prisma.jobApplication.update({
    where: { id },
    data: { status: parsed.data.status },
  });

  await createNotification({
    userId: row.studentId,
    type: "APPLICATION_STATUS",
    title: "Application updated",
    body: `Your application to ${row.job.title} is now ${parsed.data.status.toLowerCase()}.`,
    metadata: { applicationId: id, jobId: row.jobId },
  });

  return NextResponse.json({ id: updated.id, status: updated.status });
}
