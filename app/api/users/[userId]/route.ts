import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import { toPublicDirectoryProfile } from "@/lib/profile-rbac";

export const runtime = "nodejs";

export async function GET(
  _req: Request,
  ctx: { params: Promise<{ userId: string }> },
) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (!can(su, "directory:read")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { userId } = await ctx.params;
  if (!userId) {
    return NextResponse.json({ error: "Invalid user id" }, { status: 400 });
  }

  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      collegeVerificationStatus: "ACTIVE",
    },
    include: { profile: true },
  });

  if (!user) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const [postCount, connectionCount, connectionWithViewer] = await Promise.all([
    prisma.post.count({ where: { authorId: user.id } }),
    prisma.connectionRequest.count({
      where: {
        status: "ACCEPTED",
        OR: [{ fromId: user.id }, { toId: user.id }],
      },
    }),
    prisma.connectionRequest.findFirst({
      where: {
        OR: [
          { fromId: su.id, toId: user.id },
          { fromId: user.id, toId: su.id },
        ],
      },
      select: { id: true, status: true },
    }),
  ]);

  const publicProfile = toPublicDirectoryProfile(user.role, user.profile);

  const viewerCanConnect =
    can(su, "connection:create") &&
    su.id !== user.id &&
    user.role !== "ADMIN";

  return NextResponse.json({
    id: user.id,
    name: user.name,
    image: user.image,
    role: user.role,
    profile: publicProfile,
    resumeUrl:
      user.role === "STUDENT" || user.role === "ALUMNI"
        ? (user.profile?.resumeUrl ?? null)
        : null,
    postCount,
    connectionCount,
    connectionWithViewer: connectionWithViewer
      ? { id: connectionWithViewer.id, status: connectionWithViewer.status }
      : null,
    isSelf: su.id === user.id,
    viewerCanConnect,
  });
}
