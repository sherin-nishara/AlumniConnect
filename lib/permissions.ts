import type { Role, CollegeVerificationStatus } from "@prisma/client";

export type SessionUser = {
  id: string;
  email: string;
  role: Role;
  collegeVerificationStatus: CollegeVerificationStatus;
};

export type Action =
  | "profile:read_own"
  | "profile:update_own"
  | "directory:read"
  | "connection:create"
  | "connection:read_own"
  | "connection:respond"
  | "report:create"
  | "admin:users"
  | "admin:verify"
  | "admin:moderate"
  | "admin:audit";

const student: Action[] = [
  "profile:read_own",
  "profile:update_own",
  "directory:read",
  "connection:create",
  "connection:read_own",
  "connection:respond",
  "report:create",
];

const alumni: Action[] = [...student];

/** Admin: moderation and identity only — no student/alumni networking actions. */
const admin: Action[] = [
  "profile:read_own",
  "profile:update_own",
  "directory:read",
  "report:create",
  "admin:users",
  "admin:verify",
  "admin:moderate",
  "admin:audit",
];

const byRole: Record<Role, Set<Action>> = {
  STUDENT: new Set(student),
  ALUMNI: new Set(alumni),
  ADMIN: new Set(admin),
};

export function can(user: SessionUser | null, action: Action): boolean {
  if (!user) return false;
  if (
    user.collegeVerificationStatus === "SUSPENDED" ||
    user.collegeVerificationStatus === "REJECTED"
  ) {
    return false;
  }
  if (user.role === "ADMIN" && user.collegeVerificationStatus === "ACTIVE") {
    return byRole.ADMIN.has(action);
  }
  if (user.collegeVerificationStatus === "PENDING") {
    const pendingOk: Action[] = ["profile:read_own", "profile:update_own"];
    if (!pendingOk.includes(action)) return false;
    return byRole[user.role].has(action);
  }
  if (user.collegeVerificationStatus !== "ACTIVE") {
    return false;
  }
  return byRole[user.role].has(action);
}