import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { can, type SessionUser } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { createNotification } from "@/lib/notify";

export const runtime = "nodejs";


const patchSchema = z.object({
  status: z.enum(["ACCEPTED", "REJECTED"]),
});

export async function PATCH(
  req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "connection:respond")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await ctx.params;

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

  const row = await prisma.connectionRequest.findUnique({ where: { id } });
  if (!row) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (row.toId !== su.id) {
    return NextResponse.json({ error: "Only the recipient can respond." }, { status: 403 });
  }
  if (row.status !== "PENDING") {
    return NextResponse.json({ error: "Request is no longer pending." }, { status: 400 });
  }

  const updated = await prisma.connectionRequest.update({
    where: { id },
    data: { status: parsed.data.status },
  });

  if (parsed.data.status === "ACCEPTED") {
    const accepter = await prisma.user.findUnique({
      where: { id: su.id },
      select: { name: true, email: true },
    });
    const label = accepter?.name?.trim() || accepter?.email || "Someone";
    await createNotification({
      userId: row.fromId,
      type: "CONNECTION_ACCEPTED",
      title: "Connection accepted",
      body: `${label} accepted your connection request.`,
      metadata: { connectionId: id },
    });
  }

  return NextResponse.json({ id: updated.id, status: updated.status });
}