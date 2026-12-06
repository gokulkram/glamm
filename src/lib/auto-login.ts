import { cookies } from "next/headers";
import { encode } from "next-auth/jwt";
import type { AppRole, AppStatus } from "@/types/next-auth";

// Mirrors NextAuth's default JWT session lifetime (session.maxAge is unset
// in authOptions, so NextAuth falls back to this default).
const SESSION_MAX_AGE_SECONDS = 30 * 24 * 60 * 60;

/**
 * Signs a freshly-registered user in immediately, without a separate login
 * step — we just created and verified this account ourselves in the same
 * request, so there's nothing left to authenticate. Mints a NextAuth
 * session cookie directly, matching the token shape authOptions' jwt/session
 * callbacks would normally produce (src/lib/auth.ts) so getServerSession
 * reads it identically to a real credentials sign-in.
 */
export async function autoLoginUser(user: {
  id: string;
  name: string;
  email: string;
  memberId: string;
  role: AppRole;
  status: AppStatus;
}) {
  const secret = process.env.NEXTAUTH_SECRET;
  if (!secret) return; // No auto-login without it; registration itself still succeeds.

  // Best-effort: outside real request scope (e.g. a test calling this
  // function directly, matching src/lib/rate-limit.ts's getClientIp),
  // next/headers' cookies() throws — never let that break registration
  // itself, since signing in is a convenience on top of it, not a
  // requirement.
  try {
    const useSecureCookies = process.env.NEXTAUTH_URL?.startsWith("https://") ?? false;
    const cookieName = useSecureCookies ? "__Secure-next-auth.session-token" : "next-auth.session-token";

    const now = Math.floor(Date.now() / 1000);
    const token = await encode({
      secret,
      maxAge: SESSION_MAX_AGE_SECONDS,
      token: {
        name: user.name,
        email: user.email,
        sub: user.id,
        id: user.id,
        memberId: user.memberId,
        role: user.role,
        status: user.status,
        iat: now,
        exp: now + SESSION_MAX_AGE_SECONDS,
        jti: crypto.randomUUID(),
      },
    });

    const cookieStore = await cookies();
    cookieStore.set(cookieName, token, {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure: useSecureCookies,
      maxAge: SESSION_MAX_AGE_SECONDS,
    });
  } catch {
    // See comment above — swallow and let registration proceed unauthenticated.
  }
}
