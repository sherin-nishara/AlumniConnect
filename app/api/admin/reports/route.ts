import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { can, type SessionUser } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { writeAudit } from "@/lib/audit";

export const runtime = "nodejs";


const patchSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["RESOLVED", "DISMISSED"]),
});

export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "admin:moderate")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const reports = await prisma.report.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      reporter: { select: { id: true, name: true, email: true } },
      reportedUser: { select: { id: true, name: true, email: true } },
    },
  });

  return NextResponse.json({ reports });
}

export async function PATCH(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "admin:moderate")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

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

  const row = await prisma.report.findUnique({
    where: { id: parsed.data.reportId },
  });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await prisma.report.update({
    where: { id: row.id },
    data: {
      status: parsed.data.status,
      resolvedAt: new Date(),
    },
  });

  await writeAudit(su.id, "admin.report.patch", row.id, {
    status: parsed.data.status,
  });

  return NextResponse.json({ id: updated.id, status: updated.status });
}