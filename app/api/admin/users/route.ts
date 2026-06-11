import { auth } from "@/auth";
import { NextResponse } from "next/server";
import type { CollegeVerificationStatus } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { can, type SessionUser } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";


const statuses: CollegeVerificationStatus[] = [
  "UNVERIFIED",
  "PENDING",
  "ACTIVE",
  "REJECTED",
  "SUSPENDED",
];

export async function GET(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "admin:users")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const statusParam = searchParams.get("status");
  const q = (searchParams.get("q") ?? "").trim();

  const where: Prisma.UserWhereInput = {};

  if (statusParam && statuses.includes(statusParam as CollegeVerificationStatus)) {
    where.collegeVerificationStatus = statusParam as CollegeVerificationStatus;
  }

  if (q.length > 0) {
    where.OR = [
      { email: { contains: q, mode: "insensitive" } },
      { name: { contains: q, mode: "insensitive" } },
    ];
  }

  const users = await prisma.user.findMany({
    where,
    include: { profile: true },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return NextResponse.json({
    users: users.map((u) => ({
      id: u.id,
      email: u.email,
      name: u.name,
      role: u.role,
      collegeVerificationStatus: u.collegeVerificationStatus,
      emailVerified: u.emailVerified,
      profile: u.profile,
    })),
  });
}