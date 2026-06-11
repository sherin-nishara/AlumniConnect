import type { Session } from "next-auth";
import type { SessionUser } from "@/lib/permissions";

export function toSessionUser(session: Session | null): SessionUser | null {
  const u = session?.user;
  if (!u?.id || !u.email || !u.role || !u.collegeVerificationStatus) return null;
  return {
    id: u.id,
    email: u.email,
    role: u.role,
    collegeVerificationStatus: u.collegeVerificationStatus,
  };
}
