import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";
import { toPublicDirectoryProfile } from "@/lib/profile-rbac";

export const runtime = "nodejs";

/** Suggested alumni for students (skill overlap), excluding self and admins. */
export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role !== "STUDENT" || su.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const me = await prisma.user.findUnique({
    where: { id: su.id },
    include: { profile: true },
  });
  const mySkills = me?.profile?.skills ?? [];
  if (mySkills.length === 0) {
    const fallback = await prisma.user.findMany({
      where: {
        role: "ALUMNI",
        collegeVerificationStatus: "ACTIVE",
        id: { not: su.id },
      },
      include: { profile: true },
      orderBy: { name: "asc" },
      take: 6,
    });
    return NextResponse.json({
      alumni: fallback.map((u) => ({
        id: u.id,
        name: u.name,
        role: u.role,
        profile: toPublicDirectoryProfile(u.role, u.profile),
      })),
    });
  }

  const alumni = await prisma.user.findMany({
    where: {
      role: "ALUMNI",
      collegeVerificationStatus: "ACTIVE",
      id: { not: su.id },
      profile: {
        is: {
          skills: { hasSome: mySkills },
        },
      },
    },
    include: { profile: true },
    take: 8,
  });

  return NextResponse.json({
    alumni: alumni.map((u) => ({
      id: u.id,
      name: u.name,
      role: u.role,
      profile: toPublicDirectoryProfile(u.role, u.profile),
    })),
  });
}
