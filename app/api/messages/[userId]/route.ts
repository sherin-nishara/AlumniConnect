import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";
import { hasAcceptedConnection } from "@/lib/connection-utils";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ userId: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role === "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const { userId: otherId } = await ctx.params;
  if (otherId === su.id) {
    return NextResponse.json({ error: "Invalid user." }, { status: 400 });
  }

  const ok = await hasAcceptedConnection(su.id, otherId);
  if (!ok) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const messages = await prisma.message.findMany({
    where: {
      OR: [
        { senderId: su.id, recipientId: otherId },
        { senderId: otherId, recipientId: su.id },
      ],
    },
    orderBy: { createdAt: "asc" },
    take: 200,
    select: {
      id: true,
      body: true,
      createdAt: true,
      senderId: true,
    },
  });

  const peer = await prisma.user.findUnique({
    where: { id: otherId },
    select: { id: true, name: true, image: true, role: true },
  });

  return NextResponse.json({
    peer,
    messages: messages.map((m) => ({
      id: m.id,
      body: m.body,
      createdAt: m.createdAt,
      fromMe: m.senderId === su.id,
    })),
  });
}
