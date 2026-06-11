import { prisma } from "@/lib/prisma";
import { toPublicDirectoryProfile } from "@/lib/profile-rbac";
import type { Role } from "@prisma/client";

export type RecommendedAlumni = {
  id: string;
  name: string | null;
  profile: ReturnType<typeof toPublicDirectoryProfile>;
};

export type SuggestedJob = {
  id: string;
  title: string;
  company: string;
  skillsHint: string[];
};

export async function getStudentRightRail(userId: string): Promise<{
  alumni: RecommendedAlumni[];
  suggestedJobs: SuggestedJob[];
}> {
  const me = await prisma.user.findUnique({
    where: { id: userId },
    include: { profile: true },
  });
  const mySkills = me?.profile?.skills ?? [];

  let alumniRaw = await prisma.user.findMany({
    where: {
      role: "ALUMNI",
      collegeVerificationStatus: "ACTIVE",
      id: { not: userId },
      ...(mySkills.length > 0
        ? { profile: { is: { skills: { hasSome: mySkills } } } }
        : {}),
    },
    include: { profile: true },
    take: mySkills.length > 0 ? 8 : 6,
    orderBy: { name: "asc" },
  });

  if (alumniRaw.length === 0) {
    alumniRaw = await prisma.user.findMany({
      where: {
        role: "ALUMNI",
        collegeVerificationStatus: "ACTIVE",
        id: { not: userId },
      },
      include: { profile: true },
      orderBy: { name: "asc" },
      take: 5,
    });
  }

  const alumni: RecommendedAlumni[] = alumniRaw.map((u) => ({
    id: u.id,
    name: u.name,
    profile: toPublicDirectoryProfile(u.role, u.profile),
  }));

  const jobs = await prisma.job.findMany({
    where: {
      status: "APPROVED",
      ...(mySkills.length > 0
        ? { skillsHint: { hasSome: mySkills } }
        : {}),
    },
    orderBy: { createdAt: "desc" },
    take: 4,
    select: { id: true, title: true, company: true, skillsHint: true },
  });

  let suggestedJobs: SuggestedJob[] = jobs.map((j) => ({
    id: j.id,
    title: j.title,
    company: j.company,
    skillsHint: j.skillsHint,
  }));

  if (suggestedJobs.length === 0) {
    const fallback = await prisma.job.findMany({
      where: { status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 4,
      select: { id: true, title: true, company: true, skillsHint: true },
    });
    suggestedJobs = fallback.map((j) => ({
      id: j.id,
      title: j.title,
      company: j.company,
      skillsHint: j.skillsHint,
    }));
  }

  return { alumni, suggestedJobs };
}

export async function getAlumniRightRail(postedById: string): Promise<{
  pendingJobCount: number;
  totalApplicants: number;
  liveJobsCount: number;
}> {
  const [pendingJobCount, totalApplicants, liveJobsCount] = await Promise.all([
    prisma.job.count({
      where: { postedById, status: "PENDING_APPROVAL" },
    }),
    prisma.jobApplication.count({
      where: { job: { postedById } },
    }),
    prisma.job.count({
      where: { postedById, status: "APPROVED" },
    }),
  ]);

  return { pendingJobCount, totalApplicants, liveJobsCount };
}

export async function getRightRailForUser(
  userId: string,
  role: Role,
): Promise<
  | { role: "STUDENT"; alumni: RecommendedAlumni[]; suggestedJobs: SuggestedJob[] }
  | {
      role: "ALUMNI";
      pendingJobCount: number;
      totalApplicants: number;
      liveJobsCount: number;
    }
  | null
> {
  if (role === "STUDENT") {
    const data = await getStudentRightRail(userId);
    return { role: "STUDENT", ...data };
  }
  if (role === "ALUMNI") {
    const data = await getAlumniRightRail(userId);
    return { role: "ALUMNI", ...data };
  }
  return null;
}
