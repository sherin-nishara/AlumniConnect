import { auth } from "@/auth";
import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { can } from "@/lib/permissions";
import { toSessionUser } from "@/lib/session-user";
import {
  filterOwnProfileRecord,
  getDisallowedPatchKeys,
} from "@/lib/profile-rbac";
import { createNotification } from "@/lib/notify";

export const runtime = "nodejs";

const urlOrNull = z.union([z.string().url().max(2000), z.null()]);

const patchSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  headline: z.string().max(200).optional().nullable(),
  bio: z.string().max(5000).optional().nullable(),
  graduationYear: z.number().int().min(1950).max(2100).optional().nullable(),
  major: z.string().max(200).optional().nullable(),
  employer: z.string().max(200).optional().nullable(),
  jobTitle: z.string().max(200).optional().nullable(),
  skills: z.array(z.string().max(80)).max(50).optional(),
  openToMentorship: z.boolean().optional(),
  yearsExperience: z.number().int().min(0).max(80).optional().nullable(),
  image: urlOrNull.optional(),
  resumeUrl: urlOrNull.optional(),
});

/** Empty / whitespace-only strings become null so Zod URL checks do not fail on "clear field". */
function normalizeProfilePatchBody(raw: Record<string, unknown>): Record<string, unknown> {
  const next = { ...raw };
  for (const key of ["image", "resumeUrl"] as const) {
    const v = next[key];
    if (v === "" || (typeof v === "string" && v.trim() === "")) {
      next[key] = null;
    }
  }
  return next;
}

export async function GET() {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role === "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!can(su, "profile:read_own")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const user = await prisma.user.findUnique({
    where: { id: su.id },
    include: { profile: true },
  });
  if (!user) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const canUseConnections = can(su, "connection:create");

  return NextResponse.json({
    email: user.email,
    name: user.name,
    image: user.image,
    role: user.role,
    collegeVerificationStatus: user.collegeVerificationStatus,
    capabilities: { canUseConnections },
    profile: filterOwnProfileRecord(user.role, user.profile),
  });
}

export async function PATCH(req: Request) {
  const session = await auth();
  const su = session ? toSessionUser(session) : null;
  if (!su) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (su.role === "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!can(su, "profile:update_own")) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (!json || typeof json !== "object" || Array.isArray(json)) {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const rawKeys = Object.keys(json as Record<string, unknown>);
  const disallowed = getDisallowedPatchKeys(su.role, rawKeys);
  if (disallowed.length > 0) {
    return NextResponse.json(
      {
        error: `Fields not allowed for your role: ${disallowed.join(", ")}`,
      },
      { status: 400 },
    );
  }

  const parsed = patchSchema.safeParse(normalizeProfilePatchBody(json as Record<string, unknown>));
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", issues: parsed.error.flatten() },
      { status: 400 },
    );
  }
  const b = parsed.data;

  if (b.name !== undefined) {
    await prisma.user.update({
      where: { id: su.id },
      data: { name: b.name },
    });
  }

  const profileData = {
    headline: b.headline,
    bio: b.bio,
    graduationYear: b.graduationYear,
    major: b.major,
    employer: b.employer,
    jobTitle: b.jobTitle,
    skills: b.skills,
    openToMentorship: b.openToMentorship,
    yearsExperience: b.yearsExperience,
    resumeUrl: b.resumeUrl,
  };
  const hasProfileField = Object.values(profileData).some((v) => v !== undefined);

  if (hasProfileField) {
    await prisma.profile.upsert({
      where: { userId: su.id },
      create: {
        userId: su.id,
        headline: b.headline ?? undefined,
        bio: b.bio ?? undefined,
        graduationYear: b.graduationYear ?? undefined,
        major: b.major ?? undefined,
        employer: b.employer ?? undefined,
        jobTitle: b.jobTitle ?? undefined,
        skills: b.skills ?? [],
        openToMentorship: b.openToMentorship ?? false,
        yearsExperience: b.yearsExperience ?? undefined,
        resumeUrl: b.resumeUrl ?? undefined,
      },
      update: {
        ...(b.headline !== undefined ? { headline: b.headline } : {}),
        ...(b.bio !== undefined ? { bio: b.bio } : {}),
        ...(b.graduationYear !== undefined ? { graduationYear: b.graduationYear } : {}),
        ...(b.major !== undefined ? { major: b.major } : {}),
        ...(b.employer !== undefined ? { employer: b.employer } : {}),
        ...(b.jobTitle !== undefined ? { jobTitle: b.jobTitle } : {}),
        ...(b.skills !== undefined ? { skills: b.skills } : {}),
        ...(b.openToMentorship !== undefined
          ? { openToMentorship: b.openToMentorship }
          : {}),
        ...(b.yearsExperience !== undefined
          ? { yearsExperience: b.yearsExperience }
          : {}),
        ...(b.resumeUrl !== undefined ? { resumeUrl: b.resumeUrl } : {}),
      },
    });
  }

  if (b.image !== undefined) {
    await prisma.user.update({
      where: { id: su.id },
      data: { image: b.image },
    });
  }

  const user = await prisma.user.findUnique({
    where: { id: su.id },
    include: { profile: true },
  });

  const hasAnyChange =
    rawKeys.length > 0 &&
    (b.name !== undefined ||
      hasProfileField ||
      b.image !== undefined);

  if (hasAnyChange) {
    await createNotification({
      userId: su.id,
      type: "PROFILE_UPDATED",
      title: "Profile updated",
      body: "Your profile was saved successfully.",
    });
  }

  const canUseConnections = can(su, "connection:create");

  return NextResponse.json({
    email: user?.email,
    name: user?.name,
    image: user?.image,
    role: user?.role,
    collegeVerificationStatus: user?.collegeVerificationStatus,
    capabilities: { canUseConnections },
    profile: user ? filterOwnProfileRecord(user.role, user.profile) : null,
  });
}
