import { describe, it, expect, vi, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { setPointEntryStatus } from "@/app/actions/points";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const match = digest.match(/\/(dashboard|login)[^;]*/i);
  return match ? match[0] : null;
}

describe("setPointEntryStatus", () => {
  let adminId: string;
  let memberId: string;
  let silverEntryId: string;
  let goldenEntryId: string;

  beforeAll(async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { memberId: "ADMIN0001" } });
    adminId = admin.id;

    await prisma.user.deleteMany({ where: { email: "dph-vitest-points@example.com" } });
    const member = await prisma.user.create({
      data: {
        memberId: "DPHVITESTPT1",
        name: "Points Test Member",
        email: "dph-vitest-points@example.com",
        mobile: "9622222202",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    memberId = member.id;

    const silver = await prisma.silverPointLedger.create({
      data: { userId: memberId, points: 1, reason: "test", sourceType: "TEST", status: "PENDING" },
    });
    silverEntryId = silver.id;

    const golden = await prisma.goldenPointLedger.create({
      data: { userId: memberId, points: 1, reason: "test", sourceType: "TEST", status: "PENDING" },
    });
    goldenEntryId = golden.id;
  });

  afterAll(async () => {
    await prisma.adminAuditLog.deleteMany({
      where: { targetId: { in: [silverEntryId, goldenEntryId] } },
    });
    await prisma.silverPointLedger.deleteMany({ where: { userId: memberId } });
    await prisma.goldenPointLedger.deleteMany({ where: { userId: memberId } });
    await prisma.user.deleteMany({ where: { id: memberId } });
    await prisma.$disconnect();
  });

  it("rejects a non-admin session", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: memberId, role: "MEMBER" } });
    let path: string | null = null;
    try {
      await setPointEntryStatus("silver", silverEntryId, "APPROVED");
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/dashboard");

    const entry = await prisma.silverPointLedger.findUniqueOrThrow({ where: { id: silverEntryId } });
    expect(entry.status).toBe("PENDING");
  });

  it("approves a silver point entry and logs the action", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await setPointEntryStatus("silver", silverEntryId, "APPROVED");
    expect(result.ok).toBe(true);

    const entry = await prisma.silverPointLedger.findUniqueOrThrow({ where: { id: silverEntryId } });
    expect(entry.status).toBe("APPROVED");

    const log = await prisma.adminAuditLog.findFirst({
      where: { targetId: silverEntryId, action: "APPROVE_POINT_ENTRY" },
    });
    expect(log?.actorId).toBe(adminId);
  });

  it("reverses a golden point entry and logs the action", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await setPointEntryStatus("golden", goldenEntryId, "REVERSED");
    expect(result.ok).toBe(true);

    const entry = await prisma.goldenPointLedger.findUniqueOrThrow({ where: { id: goldenEntryId } });
    expect(entry.status).toBe("REVERSED");

    const log = await prisma.adminAuditLog.findFirst({
      where: { targetId: goldenEntryId, action: "REVERSE_POINT_ENTRY" },
    });
    expect(log?.actorId).toBe(adminId);
  });
});
