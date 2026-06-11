import { hash } from "bcryptjs";
import { NextResponse } from "next/server";
import { z } from "zod";
import type { Role } from "@prisma/client";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { assertStudentCanRegister } from "@/lib/college";
import { createEmailVerificationToken } from "@/lib/tokens";
import { sendVerificationEmail } from "@/lib/email";

export const runtime = "nodejs";

const bodySchema = z.object({
  name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(200),
  role: z.enum(["STUDENT", "ALUMNI"]),
});

export async function POST(req: Request) {
  try {
    env();
  } catch {
    return NextResponse.json(
      { error: "Server configuration error" },
      { status: 500 },
    );
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.flatten() }, { status: 400 });
  }

  const { name, email, password, role: requestedRole } = parsed.data;
  const emailLower = email.toLowerCase().trim();
  const bootstrapEmails = env().ADMIN_BOOTSTRAP_EMAILS;
  const isBootstrap = bootstrapEmails.includes(emailLower);

  let role: Role;
  if (isBootstrap) role = "ADMIN";
  else if (requestedRole === "STUDENT") role = "STUDENT";
  else role = "ALUMNI";

  if (role === "STUDENT") {
    try {
      assertStudentCanRegister(emailLower);
    } catch {
      return NextResponse.json(
        {
          error:
            "Students must use Gmail, Outlook (Hotmail/Live), or a configured college email domain.",
        },
        { status: 403 },
      );
    }
  }

  const existing = await prisma.user.findUnique({
    where: { email: emailLower },
  });
  if (existing) {
    return NextResponse.json(
      { error: "This email is already registered." },
      { status: 409 },
    );
  }

  const passwordHash = await hash(password, 12);

  try {
    const user = await prisma.user.create({
      data: {
        email: emailLower,
        name,
        passwordHash,
        role,
        collegeVerificationStatus: "UNVERIFIED",
        profile: { create: {} },
      },
    });

    const token = await createEmailVerificationToken(user.id);
    const configured = env().NEXTAUTH_URL?.replace(/\/$/, "");
    const base = configured && configured.length > 0 ? configured : new URL(req.url).origin;
    const verifyUrl = `${base}/api/verify-email?token=${encodeURIComponent(token)}`;

    await sendVerificationEmail(emailLower, verifyUrl);
  } catch (e) {
    console.error(e);
    if (
      e instanceof Prisma.PrismaClientKnownRequestError &&
      e.code === "P5010"
    ) {
      return NextResponse.json(
        {
          error:
            "Database is not reachable. Use DATABASE_URL=postgresql://… (e.g. docker compose up -d). Avoid prisma+postgres:// unless you use Prisma’s hosted platform.",
        },
        { status: 503 },
      );
    }
    if (e instanceof Prisma.PrismaClientInitializationError) {
      return NextResponse.json(
        {
          error:
            "Could not connect to the database. Check DATABASE_URL and that PostgreSQL is running.",
        },
        { status: 503 },
      );
    }
    return NextResponse.json(
      {
        error:
          "Could not complete registration. If your email is new, try again or contact support.",
      },
      { status: 500 },
    );
  }

  return NextResponse.json({
    ok: true,
    message: "Check your email for a verification link.",
  });
}
