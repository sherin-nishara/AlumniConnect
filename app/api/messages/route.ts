import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";
import { hasAcceptedConnection } from "@/lib/connection-utils";

export const runtime = "nodejs";

const postSchema = z.object({
  recipientId: z.string().min(1),
  body: z.string().min(1).max(8000),
});

export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role === "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (su.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const accepted = await prisma.connectionRequest.findMany({
    where: {
      status: "ACCEPTED",
      OR: [{ fromId: su.id }, { toId: su.id }],
    },
  });

  const partnerIds = accepted.map((c) => (c.fromId === su.id ? c.toId : c.fromId));

  const partners = await prisma.user.findMany({
    where: { id: { in: partnerIds } },
    select: { id: true, name: true, image: true, role: true },
  });

  const threads = await Promise.all(
    partners.map(async (p) => {
      const last = await prisma.message.findFirst({
        where: {
          OR: [
            { senderId: su.id, recipientId: p.id },
            { senderId: p.id, recipientId: su.id },
          ],
        },
        orderBy: { createdAt: "desc" },
        select: { body: true, createdAt: true, senderId: true },
      });
      return {
        user: p,
        lastMessage: last
          ? { body: last.body, createdAt: last.createdAt, fromMe: last.senderId === su.id }
          : null,
      };
    }),
  );

  threads.sort((a, b) => {
    const ta = a.lastMessage?.createdAt?.getTime() ?? 0;
    const tb = b.lastMessage?.createdAt?.getTime() ?? 0;
    return tb - ta;
  });

  return NextResponse.json({ threads });
}

export async function POST(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role === "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (su.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = postSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { recipientId, body } = parsed.data;
  if (recipientId === su.id) {
    return NextResponse.json({ error: "Invalid recipient." }, { status: 400 });
  }

  const ok = await hasAcceptedConnection(su.id, recipientId);
  if (!ok) {
    return NextResponse.json(
      { error: "You can only message connected members." },
      { status: 403 },
    );
  }

  const msg = await prisma.message.create({
    data: { senderId: su.id, recipientId, body },
  });

  return NextResponse.json({
    id: msg.id,
    createdAt: msg.createdAt,
  });
}
