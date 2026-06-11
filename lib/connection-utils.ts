import type { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export function isStudentAlumniPair(roleA: Role, roleB: Role): boolean {
  return (
    (roleA === "STUDENT" && roleB === "ALUMNI") ||
    (roleA === "ALUMNI" && roleB === "STUDENT")
  );
}

export async function hasAcceptedConnection(userIdA: string, userIdB: string) {
  const row = await prisma.connectionRequest.findFirst({
    where: {
      status: "ACCEPTED",
      OR: [
        { fromId: userIdA, toId: userIdB },
        { fromId: userIdB, toId: userIdA },
      ],
    },
  });
  return !!row;
}
