import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import {
  grantDirectRegistrationSilverPoints,
  getDirectCompletionStars,
  formatStarLabel,
  SILVER_DIRECT_REGISTRATION_RULE_CODE,
} from "@/lib/points/direct-registration";

const EMAIL_FILTER = "dph-vitest-direct-points";

async function makeUser(memberId: string, email: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `96${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

async function setRuleEnabled(enabled: boolean) {
  await prisma.rewardRule.upsert({
    where: { code: SILVER_DIRECT_REGISTRATION_RULE_CODE },
    update: { isEnabled: enabled },
    create: {
      code: SILVER_DIRECT_REGISTRATION_RULE_CODE,
      name: "test",
      description: "test",
      isEnabled: enabled,
      config: { pointsPerDirectRegistration: 1, completionBonusPoints: 3, completionStars: 1 },
    },
  });
}

describe("direct-registration Silver Points rule", () => {
  let originalRuleState: boolean;

  async function cleanup() {
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(async () => {
    await cleanup();
    const existing = await prisma.rewardRule.findUnique({ where: { code: SILVER_DIRECT_REGISTRATION_RULE_CODE } });
    originalRuleState = existing?.isEnabled ?? false;
  });

  afterAll(async () => {
    await cleanup();
    await setRuleEnabled(originalRuleState);
    await prisma.$disconnect();
  });

  it("does nothing when the reward rule is disabled", async () => {
    await setRuleEnabled(false);

    const root = await makeUser("DPHPTSROOT1", `${EMAIL_FILTER}-root1@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("DPHPTSCH1", `${EMAIL_FILTER}-child1@example.com`);
    const placement = await placeUnderSponsor(child.id, root.id);

    await grantDirectRegistrationSilverPoints(placement.id);

    const entries = await prisma.silverPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(0);
  });

  it("does nothing for a Direct Entry root placement (no parent slot filled)", async () => {
    await setRuleEnabled(true);

    const root = await makeUser("DPHPTSROOT2", `${EMAIL_FILTER}-root2@example.com`);
    const rootPlacement = await placeAsNewRoot(root.id);

    await grantDirectRegistrationSilverPoints(rootPlacement.id);

    const entries = await prisma.silverPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(0);
  });

  it("awards 1 APPROVED Silver Point per direct slot filled, plus a completion bonus and star on the 3rd", async () => {
    await setRuleEnabled(true);

    const root = await makeUser("DPHPTSROOT3", `${EMAIL_FILTER}-root3@example.com`);
    await placeAsNewRoot(root.id);

    for (let i = 1; i <= 3; i++) {
      const child = await makeUser(`DPHPTSCH3${i}`, `${EMAIL_FILTER}-child3${i}@example.com`);
      const placement = await placeUnderSponsor(child.id, root.id);
      await grantDirectRegistrationSilverPoints(placement.id);
    }

    const entries = await prisma.silverPointLedger.findMany({ where: { userId: root.id }, orderBy: { createdAt: "asc" } });
    // 3 per-registration entries + 1 completion bonus entry on the 3rd.
    expect(entries).toHaveLength(4);
    expect(entries.filter((e) => e.sourceType === "DIRECT_REGISTRATION")).toHaveLength(3);
    const bonus = entries.find((e) => e.sourceType === "DIRECT_SLOTS_COMPLETE");
    expect(bonus?.points).toBe(3);
    expect(entries.every((e) => e.status === "APPROVED")).toBe(true);

    // Entries are APPROVED immediately — no manual review step — so the star shows right away.
    expect(await getDirectCompletionStars(root.id)).toBe(1);
    expect(formatStarLabel(await getDirectCompletionStars(root.id))).toBe("1 Star");
  });

  it("credits the slot's actual parent, not the original referrer, once spillover occurs", async () => {
    await setRuleEnabled(true);

    const root = await makeUser("DPHPTSROOT4", `${EMAIL_FILTER}-root4@example.com`);
    await placeAsNewRoot(root.id);

    // Fill root's 3 direct slots first (without granting, to isolate this test's assertion).
    for (let i = 1; i <= 3; i++) {
      const child = await makeUser(`DPHPTSFILL4${i}`, `${EMAIL_FILTER}-fill4${i}@example.com`);
      await placeUnderSponsor(child.id, root.id);
    }

    // A 4th referral under the same sponsor spills over onto one of root's children.
    const spillover = await makeUser("DPHPTSSPILL4", `${EMAIL_FILTER}-spill4@example.com`);
    const placement = await placeUnderSponsor(spillover.id, root.id);
    await grantDirectRegistrationSilverPoints(placement.id);

    const rootEntries = await prisma.silverPointLedger.findMany({ where: { userId: root.id } });
    expect(rootEntries).toHaveLength(0); // root's own slots were already full; root gets nothing for this one.

    const actualParent = await prisma.treePlacement.findUniqueOrThrow({ where: { id: placement.parentId! } });
    const parentEntries = await prisma.silverPointLedger.findMany({ where: { userId: actualParent.userId } });
    expect(parentEntries).toHaveLength(1);
    expect(parentEntries[0]?.sourceType).toBe("DIRECT_REGISTRATION");
  });
});
