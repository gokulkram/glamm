import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { setUserStatus } from "@/app/actions/members";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const match = digest.match(/\/(dashboard|login)[^;]*/i);
  return match ? match[0] : null;
}

describe("setUserStatus", () => {
  let adminId: string;
  let memberId: string;
  let otherMemberId: string;

  beforeAll(async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { memberId: "ADMIN0001" } });
    adminId = admin.id;

    await prisma.user.deleteMany({ where: { email: { contains: "dph-vitest-members" } } });
    const member = await prisma.user.create({
      data: {
        memberId: "DPHVITESTMB1",
        name: "Members Test",
        email: "dph-vitest-members@example.com",
        mobile: "9622222203",
        passwordHash: "x",
        role: "MEMBER",
        status: "PENDING",
      },
    });
    memberId = member.id;

    const otherMember = await prisma.user.create({
      data: {
        memberId: "DPHVITESTMB2",
        name: "Members Test Actor",
        email: "dph-vitest-members-actor@example.com",
        mobile: "9622222204",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    otherMemberId = otherMember.id;
  });

  afterAll(async () => {
    await prisma.adminAuditLog.deleteMany({ where: { targetId: { in: [memberId, otherMemberId] } } });
    await prisma.user.deleteMany({ where: { id: { in: [memberId, otherMemberId] } } });
    await prisma.$disconnect();
  });

  it("rejects a non-admin session and makes no change", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: otherMemberId, role: "MEMBER" } });
    let path: string | null = null;
    try {
      await setUserStatus(memberId, "SUSPENDED");
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/dashboard");

    const member = await prisma.user.findUniqueOrThrow({ where: { id: memberId } });
    expect(member.status).toBe("PENDING");
  });

  it("changes status and logs the action", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await setUserStatus(memberId, "SUSPENDED");
    expect(result.ok).toBe(true);

    const member = await prisma.user.findUniqueOrThrow({ where: { id: memberId } });
    expect(member.status).toBe("SUSPENDED");

    const log = await prisma.adminAuditLog.findFirst({
      where: { targetId: memberId, action: "SET_USER_STATUS" },
    });
    expect(log?.actorId).toBe(adminId);
    expect(log?.metadata).toMatchObject({ from: "PENDING", to: "SUSPENDED" });
  });

  it("refuses to change another SUPER_ADMIN's status", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await setUserStatus(adminId, "SUSPENDED");
    expect(result.ok).toBe(false);

    const admin = await prisma.user.findUniqueOrThrow({ where: { id: adminId } });
    expect(admin.status).toBe("ACTIVE");
  });
});
