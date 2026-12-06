import type { AuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { deactivateExpiredUnpaidRegistrations } from "@/lib/waiting-payment";

/** Best-effort — never let login-history logging break a real sign-in. */
async function recordLoginEvent(userId: string, ip: string) {
  try {
    const h = await headers();
    await prisma.loginEvent.create({
      data: { userId, ipAddress: ip, userAgent: h.get("user-agent") ?? undefined },
    });
  } catch (error) {
    console.error("recordLoginEvent failed:", error);
  }
}

/** Best-effort — never let failed-attempt logging break the error response. */
async function recordFailedLoginAttempt(identifier: string, ip: string, reason: string) {
  try {
    await prisma.failedLoginAttempt.create({ data: { identifier, ipAddress: ip, reason } });
  } catch (error) {
    console.error("recordFailedLoginAttempt failed:", error);
  }
}

// The wire field is still named "email" for backward compatibility with
// existing forms/calls, but it accepts a username, Member ID, email address,
// or mobile number — validated as a non-empty string rather than strict
// email format.
const credentialsSchema = z.object({
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

const LOGIN_ATTEMPT_LIMIT = 5;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;

export const authOptions: AuthOptions = {
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    CredentialsProvider({
      name: "Credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(rawCredentials) {
        const parsed = credentialsSchema.safeParse(rawCredentials);
        if (!parsed.success) return null;
        const { email: identifier, password } = parsed.data;

        const ip = await getClientIp();
        const limit = rateLimit(`login:${identifier.toLowerCase()}:${ip}`, LOGIN_ATTEMPT_LIMIT, LOGIN_WINDOW_MS);
        if (!limit.allowed) {
          await recordFailedLoginAttempt(identifier, ip, "RATE_LIMITED");
          throw new Error("Too many login attempts. Try again in a few minutes.");
        }

        // Unpaid registrations past their 30 days are deactivated before anyone signs in.
        await deactivateExpiredUnpaidRegistrations().catch(() => []);

        const user = await prisma.user.findFirst({
          where: {
            OR: [
              { email: identifier.toLowerCase() },
              { username: identifier },
              { memberId: identifier.toUpperCase() },
              { mobile: identifier },
            ],
          },
        });
        if (!user) {
          await recordFailedLoginAttempt(identifier, ip, "NOT_FOUND");
          return null;
        }

        if (user.status === "SUSPENDED" || user.status === "INACTIVE") {
          await recordFailedLoginAttempt(identifier, ip, "ACCOUNT_SUSPENDED_OR_INACTIVE");
          return null;
        }

        const passwordMatches = await bcrypt.compare(password, user.passwordHash);
        if (!passwordMatches) {
          await recordFailedLoginAttempt(identifier, ip, "WRONG_PASSWORD");
          return null;
        }

        await recordLoginEvent(user.id, ip);

        return {
          id: user.id,
          memberId: user.memberId,
          name: user.name,
          email: user.email,
          role: user.role,
          status: user.status,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.memberId = user.memberId;
        token.role = user.role;
        token.status = user.status;
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id;
      session.user.memberId = token.memberId;
      session.user.role = token.role;
      session.user.status = token.status;
      return session;
    },
  },
};
