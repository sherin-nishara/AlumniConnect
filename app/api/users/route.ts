import { auth } from "@/auth";
import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { toPublicDirectoryProfile } from "@/lib/profile-rbac";

export const runtime = "nodejs";


export async function GET(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "directory:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const q = (searchParams.get("q") ?? "").trim();
  const role = searchParams.get("role");
  const major = (searchParams.get("major") ?? "").trim();

  const where: Prisma.UserWhereInput = {
    collegeVerificationStatus: "ACTIVE",
    id: { not: su.id },
  };

  if (role === "STUDENT" || role === "ALUMNI" || role === "ADMIN") {
    where.role = role;
  }

  if (major.length > 0) {
    where.profile = {
      is: { major: { contains: major, mode: "insensitive" } },
    };
  }

  if (q.length > 0) {
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { email: { contains: q, mode: "insensitive" } },
      {
        profile: {
          is: { headline: { contains: q, mode: "insensitive" } },
        },
      },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    include: { profile: true },
    orderBy: { name: "asc" },
    take: 60,
  });

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      profile: toPublicDirectoryProfile(u.role, u.profile),
    })),
  });
}