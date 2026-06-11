import type { Role, CollegeVerificationStatus } from "@prisma/client";
import type { DefaultSession } from "next-auth";

declare module "next-auth" {
  interface Session {
    user: DefaultSession["user"] & {
      id: string;
      role: Role;
      collegeVerificationStatus: CollegeVerificationStatus;
    };
  }

  interface User {
    role: Role;
    collegeVerificationStatus: CollegeVerificationStatus;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    role?: Role;
    collegeVerificationStatus?: CollegeVerificationStatus;
    email?: string;
  }
}