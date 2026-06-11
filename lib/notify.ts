import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export type NotificationType =
  | "PROFILE_UPDATED"
  | "CONNECTION_REQUEST"
  | "CONNECTION_ACCEPTED"
  | "ALUMNI_APPROVED"
  | "JOB_APPROVED"
  | "JOB_REJECTED"
  | "JOB_APPLICATION"
  | "APPLICATION_STATUS";

export async function createNotification(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body?: string | null;
  metadata?: Prisma.InputJsonValue;
}) {
  await prisma.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      title: input.title,
      body: input.body ?? null,
      metadata: input.metadata ?? undefined,
    },
  });
}
