import { DefaultSession } from "next-auth";

export type AppRole = "SUPER_ADMIN" | "MEMBER" | "CUSTOMER";
export type AppStatus = "PENDING" | "ACTIVE" | "SUSPENDED" | "INACTIVE";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      memberId: string;
      role: AppRole;
      status: AppStatus;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    memberId: string;
    role: AppRole;
    status: AppStatus;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    memberId: string;
    role: AppRole;
    status: AppStatus;
  }
}
