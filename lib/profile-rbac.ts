import type { Profile, Role } from "@prisma/client";

/** Keys accepted in PATCH /api/profile JSON (top-level). */
export const PROFILE_PATCH_KEYS = [
  "name",
  "image",
  "headline",
  "bio",
  "graduationYear",
  "major",
  "employer",
  "jobTitle",
  "skills",
  "openToMentorship",
  "yearsExperience",
  "resumeUrl",
] as const;

export type ProfilePatchKey = (typeof PROFILE_PATCH_KEYS)[number];

const ADMIN_PATCH = new Set<ProfilePatchKey>([
  "name",
  "headline",
  "bio",
  "graduationYear",
  "major",
]);

const STUDENT_PATCH = new Set<ProfilePatchKey>([
  "name",
  "image",
  "headline",
  "bio",
  "graduationYear",
  "major",
  "skills",
  "resumeUrl",
]);

const ALUMNI_PATCH = new Set<ProfilePatchKey>([...PROFILE_PATCH_KEYS]);

const BY_ROLE: Record<Role, Set<ProfilePatchKey>> = {
  ADMIN: ADMIN_PATCH,
  STUDENT: STUDENT_PATCH,
  ALUMNI: ALUMNI_PATCH,
};

export function getAllowedPatchKeys(role: Role): Set<ProfilePatchKey> {
  return BY_ROLE[role];
}

/**
 * Strict validation: every key present in the request body must be allowed for the role.
 * Pass the raw object keys from the client JSON (before zod strips unknown keys).
 */
export function getDisallowedPatchKeys(
  role: Role,
  bodyKeys: string[],
): string[] {
  const allowed = getAllowedPatchKeys(role);
  return bodyKeys.filter((k) => !allowed.has(k as ProfilePatchKey));
}

export function getRoleDisplayLabel(role: Role): string {
  switch (role) {
    case "ADMIN":
      return "Admin";
    case "STUDENT":
      return "Student";
    case "ALUMNI":
      return "Alumni";
    default:
      return "Member";
  }
}

export function filterOwnProfileRecord(
  role: Role,
  profile: Profile | null,
): Partial<Profile> & { id?: string } | null {
  if (!profile) return null;

  const common = {
    id: profile.id,
    headline: profile.headline,
    bio: profile.bio,
    graduationYear: profile.graduationYear,
    major: profile.major,
  };

  if (role === "ADMIN") {
    return {
      id: profile.id,
      headline: profile.headline,
      bio: profile.bio,
      graduationYear: profile.graduationYear,
      major: profile.major,
    };
  }

  if (role === "STUDENT") {
    return {
      ...common,
      skills: profile.skills,
      resumeUrl: profile.resumeUrl,
    };
  }

  return { ...profile };
}

export type PublicDirectoryProfile = {
  headline: string | null;
  major: string | null;
  bio: string | null;
  graduationYear: number | null;
  employer: string | null;
  jobTitle: string | null;
  skills: string[];
  openToMentorship: boolean;
  yearsExperience: number | null;
};

export function toPublicDirectoryProfile(
  targetRole: Role,
  profile: Profile | null,
): PublicDirectoryProfile | null {
  if (!profile) return null;

  const base = {
    headline: profile.headline,
    major: profile.major,
    bio: null as string | null,
    graduationYear: null as number | null,
    employer: null as string | null,
    jobTitle: null as string | null,
    skills: [] as string[],
    openToMentorship: false,
    yearsExperience: null as number | null,
  };

  if (targetRole === "ADMIN") {
    return {
      headline: profile.headline,
      major: profile.major,
      bio: null,
      graduationYear: null,
      employer: null,
      jobTitle: null,
      skills: [],
      openToMentorship: false,
      yearsExperience: null,
    };
  }

  if (targetRole === "STUDENT") {
    return {
      ...base,
      bio: profile.bio,
      graduationYear: profile.graduationYear,
      skills: profile.skills ?? [],
    };
  }

  return {
    headline: profile.headline,
    major: profile.major,
    bio: profile.bio,
    graduationYear: profile.graduationYear,
    employer: profile.employer,
    jobTitle: profile.jobTitle,
    skills: profile.skills ?? [],
    openToMentorship: profile.openToMentorship,
    yearsExperience: profile.yearsExperience,
  };
}
