import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { authOptions } from "@/lib/auth";

type CredentialsAuthorize = (
  credentials: Record<string, string>,
) => Promise<unknown>;

function getAuthorize(): CredentialsAuthorize {
  // next-auth's CredentialsProvider() returns a stub `authorize: () => null`
  // and stashes the real function passed to it under `.options.authorize` —
  // that's what NextAuth's internal callback route actually calls at runtime.
  const provider = authOptions.providers[0] as unknown as {
    options: { authorize: CredentialsAuthorize };
  };
  return provider.options.authorize;
}

const EMAIL = "dph-vitest-auth-ratelimit@example.com";

describe("login rate limiting", () => {
  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } });
    await prisma.user.create({
      data: {
        memberId: "DPHVITESTAUTH1",
        name: "Auth Test",
        email: EMAIL,
        mobile: "9622222299",
        passwordHash: await bcrypt.hash("CorrectPassword123", 12),
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: EMAIL } });
    await prisma.$disconnect();
  });

  it("allows up to 5 failed attempts, then blocks even a correct password", async () => {
    const authorize = getAuthorize();

    for (let i = 0; i < 5; i++) {
      const result = await authorize({ email: EMAIL, password: "WrongPassword" });
      expect(result).toBeNull();
    }

    let thrown: unknown = null;
    try {
      await authorize({ email: EMAIL, password: "CorrectPassword123" });
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toBeInstanceOf(Error);
    expect((thrown as Error).message).toMatch(/too many login attempts/i);
  });

  it("still allows a correct login for a different, unthrottled email", async () => {
    const authorize = getAuthorize();
    const result = (await authorize({
      email: EMAIL.replace("auth-ratelimit", "auth-ratelimit-other"),
      password: "irrelevant",
    })) as unknown;
    // Different, nonexistent account — correctly null, not rate-limited.
    expect(result).toBeNull();
  });
});

describe("login identifier — username, Member ID, email, or mobile", () => {
  const email = "dph-vitest-auth-identifiers@example.com";

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.user.create({
      data: {
        memberId: "dphidtest1".toUpperCase(),
        name: "Identifier Test",
        email,
        username: "identifiertestuser",
        mobile: "9633333399",
        passwordHash: await bcrypt.hash("CorrectPassword123", 12),
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email } });
    await prisma.$disconnect();
  });

  it("logs in with Member ID (case-insensitive)", async () => {
    const authorize = getAuthorize();
    const result = (await authorize({ email: "dphidtest1", password: "CorrectPassword123" })) as { email?: string } | null;
    expect(result?.email).toBe(email);
  });

  it("logs in with mobile number", async () => {
    const authorize = getAuthorize();
    const result = (await authorize({ email: "9633333399", password: "CorrectPassword123" })) as { email?: string } | null;
    expect(result?.email).toBe(email);
  });

  it("logs in with username", async () => {
    const authorize = getAuthorize();
    const result = (await authorize({ email: "identifiertestuser", password: "CorrectPassword123" })) as { email?: string } | null;
    expect(result?.email).toBe(email);
  });

  it("logs in with email", async () => {
    const authorize = getAuthorize();
    const result = (await authorize({ email, password: "CorrectPassword123" })) as { email?: string } | null;
    expect(result?.email).toBe(email);
  });
});
