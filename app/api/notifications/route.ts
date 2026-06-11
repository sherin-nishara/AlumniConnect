import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";

const DEFAULT_LIMIT = 30;

export async function GET(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "profile:read_own")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(
    60,
    Math.max(1, parseInt(searchParams.get("limit") ?? String(DEFAULT_LIMIT), 10) || DEFAULT_LIMIT),
  );

  const [items, unreadCount] = await Promise.all([
    prisma.notification.findMany({
      where: { userId: su.id },
      orderBy: { createdAt: "desc" },
      take: limit,
    }),
    prisma.notification.count({
      where: { userId: su.id, readAt: null },
    }),
  ]);

  return NextResponse.json({
    notifications: items.map((n) => ({
      id: n.id,
      type: n.type,
      title: n.title,
      body: n.body,
      readAt: n.readAt?.toISOString() ?? null,
      createdAt: n.createdAt.toISOString(),
      metadata: n.metadata,
    })),
    unreadCount,
  });
}

export async function POST(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "profile:read_own")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  await prisma.notification.updateMany({
    where: { userId: su.id, readAt: null },
    data: { readAt: new Date() },
  });

  return NextResponse.json({ ok: true });
}
