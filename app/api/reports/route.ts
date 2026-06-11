import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";


const postSchema = z.object({
  reportedUserId: z.string().min(1),
  reason: z.string().min(10).max(4000),
  postId: z.string().min(1).optional(),
});

export async function POST(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "report:create")) {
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

  const { reportedUserId, reason, postId: flaggedPostId } = parsed.data;
  if (reportedUserId === su.id) {
    return NextResponse.json({ error: "Invalid report target." }, { status: 400 });
  }

  const target = await prisma.user.findUnique({ where: { id: reportedUserId } });
  if (!target) {
    return NextResponse.json({ error: "User not found." }, { status: 404 });
  }

  let postId: string | undefined;
  if (flaggedPostId) {
    const post = await prisma.post.findUnique({ where: { id: flaggedPostId } });
    if (!post || post.authorId !== reportedUserId) {
      return NextResponse.json({ error: "Invalid post for this report." }, { status: 400 });
    }
    postId = post.id;
  }

  const report = await prisma.report.create({
    data: {
      reporterId: su.id,
      reportedUserId,
      postId: postId ?? null,
      reason,
    },
  });

  return NextResponse.json({ id: report.id });
}