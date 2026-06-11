import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { CollegeVerificationStatus, Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { can, type SessionUser } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { writeAudit } from "@/lib/audit";
import { createNotification } from "@/lib/notify";

export const runtime = "nodejs";


const patchSchema = z.object({
  collegeVerificationStatus: z
    .enum(["UNVERIFIED", "PENDING", "ACTIVE", "REJECTED", "SUSPENDED"])
    .optional(),
  role: z.enum(["STUDENT", "ALUMNI", "ADMIN"]).optional(),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "admin:moderate")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;
  if (id === su.id) {
    return NextResponse.json({ error: "Cannot modify your own account here." }, { status: 400 });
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

  const before = await prisma.user.findUnique({ where: { id } });
  if (!before) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const data: {
    collegeVerificationStatus?: CollegeVerificationStatus;
    role?: Role;
  } = {};
  if (parsed.data.collegeVerificationStatus !== undefined) {
    data.collegeVerificationStatus = parsed.data.collegeVerificationStatus;
  }
  if (parsed.data.role !== undefined) {
    data.role = parsed.data.role;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "No changes." }, { status: 400 });
  }

  const updated = await prisma.user.update({
    where: { id },
    data,
    include: { profile: true },
  });

  await writeAudit(su.id, "admin.user.patch", id, {
    before: {
      role: before.role,
      collegeVerificationStatus: before.collegeVerificationStatus,
    },
    after: {
      role: updated.role,
      collegeVerificationStatus: updated.collegeVerificationStatus,
    },
  });

  const becameActiveAlumni =
    before.role === "ALUMNI" &&
    updated.role === "ALUMNI" &&
    before.collegeVerificationStatus === "PENDING" &&
    updated.collegeVerificationStatus === "ACTIVE";

  if (becameActiveAlumni) {
    await createNotification({
      userId: id,
      type: "ALUMNI_APPROVED",
      title: "Alumni approved",
      body: "Your alumni account is now active. You can use the full directory and networking features.",
    });
  }

  return NextResponse.json({
    id: updated.id,
    email: updated.email,
    name: updated.name,
    role: updated.role,
    collegeVerificationStatus: updated.collegeVerificationStatus,
    profile: updated.profile,
  });
}