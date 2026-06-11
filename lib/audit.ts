import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";

export async function writeAudit(
  actorId: string,
  action: string,
  targetId?: string | null,
  details?: Prisma.InputJsonValue,
) {
  await prisma.auditLog.create({
    data: {
      actorId,
      action,
      targetId: targetId ?? undefined,
      details: details ?? undefined,
    },
  });
}
