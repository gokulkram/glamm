import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { updateAppSetting } from "@/app/actions/settings";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const KEY = "vitest_test_setting";

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const match = digest.match(/\/(dashboard|login)[^;]*/i);
  return match ? match[0] : null;
}

describe("updateAppSetting", () => {
  let adminId: string;
  let memberId: string;

  beforeAll(async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { memberId: "ADMIN0001" } });
    adminId = admin.id;

    await prisma.user.deleteMany({ where: { email: "dph-vitest-settings@example.com" } });
    const member = await prisma.user.create({
      data: {
        memberId: "DPHVITESTSET1",
        name: "Settings Test",
        email: "dph-vitest-settings@example.com",
        mobile: "9622222209",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    memberId = member.id;

    await prisma.appSetting.deleteMany({ where: { key: KEY } });
  });

  afterAll(async () => {
    await prisma.adminAuditLog.deleteMany({ where: { targetId: KEY } });
    await prisma.appSetting.deleteMany({ where: { key: KEY } });
    await prisma.user.deleteMany({ where: { id: memberId } });
    await prisma.$disconnect();
  });

  it("rejects a non-admin session", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: memberId, role: "MEMBER" } });
    let path: string | null = null;
    try {
      await updateAppSetting(KEY, "hacked");
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/dashboard");

    const setting = await prisma.appSetting.findUnique({ where: { key: KEY } });
    expect(setting).toBeNull();
  });

  it("creates then updates the setting, logging each change", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });

    await updateAppSetting(KEY, "first-value");
    let setting = await prisma.appSetting.findUniqueOrThrow({ where: { key: KEY } });
    expect(setting.value).toBe("first-value");

    await updateAppSetting(KEY, "second-value");
    setting = await prisma.appSetting.findUniqueOrThrow({ where: { key: KEY } });
    expect(setting.value).toBe("second-value");

    const logs = await prisma.adminAuditLog.findMany({ where: { targetId: KEY } });
    expect(logs).toHaveLength(2);
    expect(logs.every((l) => l.actorId === adminId)).toBe(true);
  });
});
