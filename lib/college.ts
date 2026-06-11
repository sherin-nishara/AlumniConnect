import type { Role } from "@prisma/client";
import { env } from "@/lib/env";

/** Personal inbox providers always allowed for student signup (in addition to college domains). */
const CONSUMER_EMAIL_DOMAINS = new Set([
  "gmail.com",
  "outlook.com",
  "hotmail.com",
  "live.com",
]);

export function emailDomain(email: string): string | null {
  return email.split("@")[1]?.toLowerCase() ?? null;
}

export function isConsumerEmailDomain(domain: string): boolean {
  return CONSUMER_EMAIL_DOMAINS.has(domain.toLowerCase());
}

export function isInstitutionalEmail(email: string): boolean {
  const domain = emailDomain(email);
  if (!domain) return false;
  return env().ALLOWED_EMAIL_DOMAINS.includes(domain);
}

/** Student may register if email is Gmail/Outlook (etc.) or matches configured college domains. */
export function assertStudentCanRegister(email: string) {
  const domain = emailDomain(email);
  if (!domain) throw new Error("STUDENT_EMAIL_DOMAIN");
  if (isConsumerEmailDomain(domain)) return;
  if (isInstitutionalEmail(email)) return;
  throw new Error("STUDENT_EMAIL_DOMAIN");
}

export function statusAfterEmailVerified(
  role: Role,
  email: string,
): "ACTIVE" | "PENDING" {
  if (role === "ADMIN" || role === "STUDENT") return "ACTIVE";
  return isInstitutionalEmail(email) ? "ACTIVE" : "PENDING";
}