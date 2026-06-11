import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { createNotification } from "@/lib/notify";
import { isStudentAlumniPair } from "@/lib/connection-utils";

export const runtime = "nodejs";


export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "connection:read_own")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const rows = await prisma.connectionRequest.findMany({
    where: {
      OR: [{ fromId: su.id }, { toId: su.id }],
    },
    include: {
      fromUser: { include: { profile: true } },
      toUser: { include: { profile: true } },
    },
    orderBy: { updatedAt: "desc" },
  });

  return NextResponse.json({
    connections: rows.map((r) => ({
      id: r.id,
      status: r.status,
      fromUser: {
        id: r.fromUser.id,
        name: r.fromUser.name,
        role: r.fromUser.role,
        profile: r.fromUser.profile,
      },
      toUser: {
        id: r.toUser.id,
        name: r.toUser.name,
        role: r.toUser.role,
        profile: r.toUser.profile,
      },
    })),
  });
}

const postSchema = z.object({
  toUserId: z.string().min(1),
});

export async function POST(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "connection:create")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (su.role === "ADMIN") {
    return NextResponse.json(
      { error: "Administrators cannot send connection requests." },
      { status: 403 },
    );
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
  const { toUserId } = parsed.data;
  if (toUserId === su.id) {
    return NextResponse.json({ error: "Cannot connect to yourself." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({
    where: { id: toUserId },
  });
  if (!target || target.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "User not available." }, { status: 404 });
  }

  if (target.role === "ADMIN") {
    return NextResponse.json({ error: "User not available." }, { status: 404 });
  }

  if (!isStudentAlumniPair(su.role, target.role)) {
    return NextResponse.json(
      { error: "Connections are only between students and alumni." },
      { status: 400 },
    );
  }

  try {
    const created = await prisma.connectionRequest.create({
      data: {
        fromId: su.id,
        toId: toUserId,
        status: "PENDING",
      },
    });

    const fromUser = await prisma.user.findUnique({
      where: { id: su.id },
      select: { name: true, email: true },
    });
    const label = fromUser?.name?.trim() || fromUser?.email || "Someone";

    await createNotification({
      userId: toUserId,
      type: "CONNECTION_REQUEST",
      title: "New connection request",
      body: `${label} wants to connect with you.`,
      metadata: { connectionId: created.id, fromUserId: su.id },
    });

    return NextResponse.json({ id: created.id, status: created.status });
  } catch {
    return NextResponse.json(
      { error: "Request already exists or could not be created." },
      { status: 409 },
    );
  }
}