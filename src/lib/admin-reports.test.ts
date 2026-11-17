import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import { getAchieversList, getMemberStatusBreakdown, getTotalCollection, getTotalJoiningStats } from "@/lib/admin-reports";

const EMAIL_FILTER = "dph-vitest-adminreports";

async function makeMember(memberId: string, email: string, status: "ACTIVE" | "PENDING" = "ACTIVE") {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `92${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status,
    },
  });
}

describe("admin reports", () => {
  beforeAll(async () => {
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  });

  afterAll(async () => {
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("getTotalJoiningStats / getMemberStatusBreakdown / getTotalCollection run without error and return sane shapes", async () => {
    const joining = await getTotalJoiningStats();
    expect(joining.members).toBeGreaterThanOrEqual(0);
    expect(joining.customers).toBeGreaterThanOrEqual(0);

    const breakdown = await getMemberStatusBreakdown();
    expect(breakdown).toHaveProperty("ACTIVE");
    expect(breakdown).toHaveProperty("PENDING");

    const collection = await getTotalCollection();
    expect(collection.totalInr).toBeGreaterThanOrEqual(0);
    expect(collection.paidOrderCount).toBeGreaterThanOrEqual(0);
  });

  it("ranks achievers by unlocked-achievement count, excludes members with only the trivial badge", async () => {
    // Root with 3 filled direct slots + deep enough level -> several achievements.
    const topRoot = await makeMember("DPHREPTOP", `${EMAIL_FILTER}-top@example.com`);
    await placeAsNewRoot(topRoot.id);
    for (let i = 1; i <= 3; i++) {
      const child = await makeMember(`DPHREPTOPCH${i}`, `${EMAIL_FILTER}-topch${i}@example.com`);
      await placeUnderSponsor(child.id, topRoot.id);
    }
    await prisma.silverPointLedger.create({
      data: { userId: topRoot.id, points: 10, reason: "test", sourceType: "test", status: "APPROVED" },
    });

    // A plain root with no downline — only the trivial "Getting Started" badge, should be excluded.
    const lonelyRoot = await makeMember("DPHREPLONELY", `${EMAIL_FILTER}-lonely@example.com`);
    await placeAsNewRoot(lonelyRoot.id);

    // A member with exactly 1 direct referral — unlocks "Team Builder" too, should appear but rank below topRoot.
    const midRoot = await makeMember("DPHREPMID", `${EMAIL_FILTER}-mid@example.com`);
    await placeAsNewRoot(midRoot.id);
    const midChild = await makeMember("DPHREPMIDCH", `${EMAIL_FILTER}-midch@example.com`);
    await placeUnderSponsor(midChild.id, midRoot.id);

    // A high limit so pre-existing seeded demo data in this dev DB can't
    // push these test fixtures out of the ranked list before we assert on them.
    const achievers = await getAchieversList(10000);
    const byMemberId = new Map(achievers.map((a) => [a.memberId, a]));

    expect(byMemberId.has("DPHREPLONELY")).toBe(false);
    expect(byMemberId.has("DPHREPTOP")).toBe(true);
    expect(byMemberId.has("DPHREPMID")).toBe(true);

    const top = byMemberId.get("DPHREPTOP")!;
    const mid = byMemberId.get("DPHREPMID")!;
    expect(top.unlockedLabels).toContain("Full House");
    expect(top.unlockedLabels).toContain("Point Earner");
    expect(mid.unlockedLabels).toContain("Team Builder");
    expect(mid.unlockedLabels).not.toContain("Full House");
    expect(top.unlockedCount).toBeGreaterThan(mid.unlockedCount);

    // Top-ranked achiever (more unlocked badges) must appear before the lower-ranked one.
    const topIndex = achievers.findIndex((a) => a.memberId === "DPHREPTOP");
    const midIndex = achievers.findIndex((a) => a.memberId === "DPHREPMID");
    expect(topIndex).toBeLessThan(midIndex);
  });
});
