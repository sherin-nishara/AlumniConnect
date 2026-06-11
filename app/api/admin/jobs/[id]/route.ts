import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { createNotification } from "@/lib/notify";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";

const patchSchema = z.object({
  status: z.enum(["APPROVED", "REJECTED"]),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "admin:users")) {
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

  const job = await prisma.job.findUnique({
    where: { id },
    select: { id: true, postedById: true, title: true, status: true },
  });
  if (!job) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (job.status !== "PENDING_APPROVAL") {
    return NextResponse.json({ error: "Job is not pending approval." }, { status: 400 });
  }

  const updated = await prisma.job.update({
    where: { id },
    data: { status: parsed.data.status },
  });

  await createNotification({
    userId: job.postedById,
    type: parsed.data.status === "APPROVED" ? "JOB_APPROVED" : "JOB_REJECTED",
    title: parsed.data.status === "APPROVED" ? "Job approved" : "Job not approved",
    body:
      parsed.data.status === "APPROVED"
        ? `${job.title} is now visible to students.`
        : `${job.title} was not approved. You can edit and resubmit if needed.`,
    metadata: { jobId: job.id },
  });

  await writeAudit(su.id, "admin.job.patch", job.id, { status: parsed.data.status });

  return NextResponse.json({ id: updated.id, status: updated.status });
}
