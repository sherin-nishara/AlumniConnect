import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { toSessionUser } from "@/lib/session-user";

export const runtime = "nodejs";

const alumniPostWhere = {
  author: {
    role: "ALUMNI" as const,
    collegeVerificationStatus: "ACTIVE" as const,
  },
};

const createSchema = z.object({
  content: z.string().min(1).max(8000),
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

  const posts = await prisma.post.findMany({
    where: alumniPostWhere,
    orderBy: { createdAt: "desc" },
    take: 40,
    include: {
      author: { select: { id: true, name: true, image: true, role: true } },
      likes: { select: { userId: true } },
    },
  });

  return NextResponse.json({
    posts: posts.map((p) => ({
      id: p.id,
      content: p.content,
      createdAt: p.createdAt,
      author: p.author,
      likeCount: p.likes.length,
      likedByMe: p.likes.some((l) => l.userId === su.id),
    })),
  });
}

export async function POST(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role !== "ALUMNI") {
    return NextResponse.json({ error: "Only alumni can publish to the feed." }, { status: 403 });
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
  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const post = await prisma.post.create({
    data: { authorId: su.id, content: parsed.data.content },
    include: {
      author: { select: { id: true, name: true, image: true, role: true } },
      likes: { select: { userId: true } },
    },
  });

  return NextResponse.json({
    post: {
      id: post.id,
      content: post.content,
      createdAt: post.createdAt,
      author: post.author,
      likeCount: 0,
      likedByMe: false,
    },
  });
}
