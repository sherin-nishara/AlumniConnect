import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";

const feedPostWhere = {
  author: {
    role: "ALUMNI" as const,
    collegeVerificationStatus: "ACTIVE" as const,
  },
};

export async function POST(
  _req: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role === "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (su.collegeVerificationStatus !== "ACTIVE") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id: postId } = await ctx.params;

  const post = await prisma.post.findFirst({
    where: { id: postId, ...feedPostWhere },
  });
  if (!post) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const existing = await prisma.postLike.findUnique({
    where: { postId_userId: { postId, userId: su.id } },
  });

  if (existing) {
    await prisma.postLike.delete({ where: { id: existing.id } });
  } else {
    await prisma.postLike.create({ data: { postId, userId: su.id } });
  }

  const likeCount = await prisma.postLike.count({ where: { postId } });

  return NextResponse.json({ liked: !existing, likeCount });
}
