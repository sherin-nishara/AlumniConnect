import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { can, type SessionUser } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";


export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "admin:audit")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const logs = await prisma.auditLog.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      actor: { select: { id: true, email: true, name: true } },
    },
  });

  return NextResponse.json({ logs });
}