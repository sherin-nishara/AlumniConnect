import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken } from "@/lib/tokens";
import { statusAfterEmailVerified } from "@/lib/college";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const token = new URL(req.url).searchParams.get("token");
  if (!token) {
    return NextResponse.redirect(new URL("/login?error=missing_token", req.url));
  }

  const tokenHash = hashToken(token);
  const record = await prisma.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!record || record.expiresAt < new Date()) {
    return NextResponse.redirect(new URL("/login?error=invalid_token", req.url));
  }

  const { user } = record;
  const nextStatus = statusAfterEmailVerified(user.role, user.email);

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: {
        emailVerified: new Date(),
        collegeVerificationStatus: nextStatus,
      },
    });
    await tx.emailVerificationToken.delete({ where: { id: record.id } });
  });

  return NextResponse.redirect(new URL("/login?verified=1", req.url));
}
