import { describe, it, expect, beforeAll, afterAll } from "vitest";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { resetPasswordToDefault } from "@/app/actions/password-reset";
import { initialResetPasswordState } from "@/lib/reset-password-action-state";
import { DEFAULT_RESET_PASSWORD } from "@/lib/password-defaults";

const EMAIL_FILTER = "dph-vitest-pwreset";

function fd(email: string) {
  const f = new FormData();
  f.set("email", email);
  return f;
}

describe("resetPasswordToDefault", () => {
  let userId: string;
  const email = `${EMAIL_FILTER}@example.com`;

  beforeAll(async () => {
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    const user = await prisma.user.create({
      data: {
        memberId: "DPHPWRESET1",
        name: "Reset Test User",
        email,
        mobile: "9622222222",
        passwordHash: await bcrypt.hash("OriginalPassword123", 12),
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    userId = user.id;
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("resets the password to the known default for a real email", async () => {
    const result = await resetPasswordToDefault(initialResetPasswordState, fd(email));
    expect(result.status).toBe("success");

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(await bcrypt.compare(DEFAULT_RESET_PASSWORD, user.passwordHash)).toBe(true);
    expect(await bcrypt.compare("OriginalPassword123", user.passwordHash)).toBe(false);
  });

  it("rejects an email with no matching account", async () => {
    const result = await resetPasswordToDefault(initialResetPasswordState, fd(`${EMAIL_FILTER}-nobody@example.com`));
    expect(result.status).toBe("error");
  });

  it("rejects a malformed email", async () => {
    const result = await resetPasswordToDefault(initialResetPasswordState, fd("not-an-email"));
    expect(result.status).toBe("error");
  });
});
