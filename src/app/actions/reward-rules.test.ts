import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { toggleRewardRule } from "@/app/actions/reward-rules";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const RULE_CODE = "VITEST_TEST_RULE";

function redirectPath(error: unknown): string | null {
  const digest = (error as { digest?: string })?.digest ?? "";
  const match = digest.match(/\/(dashboard|login)[^;]*/i);
  return match ? match[0] : null;
}

describe("toggleRewardRule", () => {
  let adminId: string;
  let memberId: string;
  let ruleId: string;
  const allCreatedRuleIds: string[] = [];

  beforeAll(async () => {
    const admin = await prisma.user.findUniqueOrThrow({ where: { memberId: "ADMIN0001" } });
    adminId = admin.id;

    await prisma.user.deleteMany({ where: { email: "dph-vitest-rewardrules@example.com" } });
    const member = await prisma.user.create({
      data: {
        memberId: "DPHVITESTRR1",
        name: "Reward Rule Test Member",
        email: "dph-vitest-rewardrules@example.com",
        mobile: "9622222201",
        passwordHash: "x",
        role: "MEMBER",
        status: "ACTIVE",
      },
    });
    memberId = member.id;
  });

  beforeEach(async () => {
    await prisma.rewardRule.deleteMany({ where: { code: RULE_CODE } });
    const rule = await prisma.rewardRule.create({
      data: {
        code: RULE_CODE,
        name: "Vitest Test Rule",
        description: "A disabled test rule.",
        isEnabled: false,
        config: { test: true },
      },
    });
    ruleId = rule.id;
    allCreatedRuleIds.push(ruleId);
  });

  afterAll(async () => {
    await prisma.adminAuditLog.deleteMany({ where: { targetId: { in: allCreatedRuleIds } } });
    await prisma.rewardRule.deleteMany({ where: { code: RULE_CODE } });
    await prisma.user.deleteMany({ where: { id: memberId } });
    await prisma.$disconnect();
  });

  it("rejects a non-admin session", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: memberId, role: "MEMBER" } });
    let path: string | null = null;
    try {
      await toggleRewardRule(ruleId, true, "A note that is definitely long enough to pass.");
    } catch (e) {
      path = redirectPath(e);
    }
    expect(path).toBe("/dashboard");

    const rule = await prisma.rewardRule.findUniqueOrThrow({ where: { id: ruleId } });
    expect(rule.isEnabled).toBe(false);
  });

  it("refuses to enable without a sufficiently detailed approval note", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const result = await toggleRewardRule(ruleId, true, "ok");
    expect(result.ok).toBe(false);

    const rule = await prisma.rewardRule.findUniqueOrThrow({ where: { id: ruleId } });
    expect(rule.isEnabled).toBe(false);
  });

  it("enables with a detailed note, storing it and logging the admin action", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    const note = "Approved per outside counsel's written memo dated 2026-10-27, reference LGL-1234.";
    const result = await toggleRewardRule(ruleId, true, note);
    expect(result.ok).toBe(true);

    const rule = await prisma.rewardRule.findUniqueOrThrow({ where: { id: ruleId } });
    expect(rule.isEnabled).toBe(true);
    expect(rule.legalReviewNote).toBe(note);
    expect(rule.updatedByAdminId).toBe(adminId);

    const log = await prisma.adminAuditLog.findFirst({
      where: { targetId: ruleId, action: "ENABLE_REWARD_RULE" },
    });
    expect(log).toBeTruthy();
    expect(log?.actorId).toBe(adminId);
  });

  it("disables without requiring a note, and logs the action", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: adminId, role: "SUPER_ADMIN" } });
    await prisma.rewardRule.update({ where: { id: ruleId }, data: { isEnabled: true } });

    const result = await toggleRewardRule(ruleId, false, "");
    expect(result.ok).toBe(true);

    const rule = await prisma.rewardRule.findUniqueOrThrow({ where: { id: ruleId } });
    expect(rule.isEnabled).toBe(false);

    const log = await prisma.adminAuditLog.findFirst({
      where: { targetId: ruleId, action: "DISABLE_REWARD_RULE" },
    });
    expect(log).toBeTruthy();
  });
});
