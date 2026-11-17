import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import {
  grantNineTierJourneySilverPoints,
  SILVER_NINE_TIER_JOURNEY_RULE_CODE,
} from "@/lib/points/nine-tier-journey";

const EMAIL_FILTER = "dph-vitest-journey";

async function makeUser(memberId: string, email: string, createdAt?: Date) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `93${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
      ...(createdAt ? { createdAt } : {}),
    },
  });
}

async function setRuleEnabled(enabled: boolean, config?: object) {
  await prisma.rewardRule.upsert({
    where: { code: SILVER_NINE_TIER_JOURNEY_RULE_CODE },
    update: { isEnabled: enabled, ...(config ? { config } : {}) },
    create: {
      code: SILVER_NINE_TIER_JOURNEY_RULE_CODE,
      name: "test",
      description: "test",
      isEnabled: enabled,
      config: config ?? { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 },
    },
  });
}

describe("Silver 9-tier journey rule", () => {
  let originalRule: { isEnabled: boolean; config: unknown } | null;

  async function cleanup() {
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(async () => {
    await cleanup();
    const existing = await prisma.rewardRule.findUnique({ where: { code: SILVER_NINE_TIER_JOURNEY_RULE_CODE } });
    originalRule = existing ? { isEnabled: existing.isEnabled, config: existing.config } : null;
  });

  afterAll(async () => {
    await cleanup();
    if (originalRule) await setRuleEnabled(originalRule.isEnabled, originalRule.config as object);
    await prisma.$disconnect();
  });

  it("does nothing when the rule is disabled", async () => {
    await setRuleEnabled(false);

    const root = await makeUser("JRNYOFFROOT", `${EMAIL_FILTER}-off-root@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("JRNYOFFCH", `${EMAIL_FILTER}-off-child@example.com`);
    const placement = await placeUnderSponsor(child.id, root.id);

    await grantNineTierJourneySilverPoints(placement.id);

    const entries = await prisma.silverPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(0);
  });

  it("awards a point to every ancestor within maxTierDepth whose own journey hasn't ended", async () => {
    await setRuleEnabled(true, { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 });

    // root1 (within journey) -> root2 (within journey) -> leaf
    const root1 = await makeUser("JRNYROOT1", `${EMAIL_FILTER}-root1@example.com`);
    await placeAsNewRoot(root1.id);
    const root2 = await makeUser("JRNYROOT2", `${EMAIL_FILTER}-root2@example.com`);
    const p2 = await placeUnderSponsor(root2.id, root1.id);
    await grantNineTierJourneySilverPoints(p2.id); // root2 is a "post" for root1.

    const leaf = await makeUser("JRNYLEAF", `${EMAIL_FILTER}-leaf@example.com`);
    const p3 = await placeUnderSponsor(leaf.id, root2.id);
    await grantNineTierJourneySilverPoints(p3.id); // leaf is a "post" for both root2 (tier 1) and root1 (tier 2).

    const root1Entries = await prisma.silverPointLedger.findMany({ where: { userId: root1.id } });
    const root2Entries = await prisma.silverPointLedger.findMany({ where: { userId: root2.id } });
    expect(root1Entries).toHaveLength(2); // root2's registration + leaf's registration.
    expect(root2Entries).toHaveLength(1); // leaf's registration only (root2 wasn't registered after itself).
    expect(root1Entries.every((e) => e.status === "APPROVED" && e.sourceType === "NINE_TIER_JOURNEY_POST")).toBe(true);
  });

  it("does not award a point to an ancestor whose own 50-day journey has already ended", async () => {
    await setRuleEnabled(true, { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 });

    const longAgo = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000); // registered 100 days ago.
    const expiredRoot = await makeUser("JRNYEXPIRED", `${EMAIL_FILTER}-expired@example.com`, longAgo);
    await placeAsNewRoot(expiredRoot.id);

    const child = await makeUser("JRNYEXPCHILD", `${EMAIL_FILTER}-expchild@example.com`);
    const placement = await placeUnderSponsor(child.id, expiredRoot.id);
    await grantNineTierJourneySilverPoints(placement.id);

    const entries = await prisma.silverPointLedger.findMany({ where: { userId: expiredRoot.id } });
    expect(entries).toHaveLength(0);
  });

  it("only credits ancestors up to maxTierDepth away, not further", async () => {
    await setRuleEnabled(true, { journeyDays: 50, maxTierDepth: 1, pointsPerRegistration: 1 });

    const grandparent = await makeUser("JRNYGP", `${EMAIL_FILTER}-gp@example.com`);
    await placeAsNewRoot(grandparent.id);
    const parent = await makeUser("JRNYPARENT", `${EMAIL_FILTER}-parent@example.com`);
    const pParent = await placeUnderSponsor(parent.id, grandparent.id);
    await grantNineTierJourneySilverPoints(pParent.id);

    const child = await makeUser("JRNYCHILD", `${EMAIL_FILTER}-child@example.com`);
    const pChild = await placeUnderSponsor(child.id, parent.id);
    await grantNineTierJourneySilverPoints(pChild.id);

    const parentEntries = await prisma.silverPointLedger.findMany({ where: { userId: parent.id } });
    const grandparentEntries = await prisma.silverPointLedger.findMany({ where: { userId: grandparent.id } });
    expect(parentEntries).toHaveLength(1); // tier-1 ancestor of child.
    expect(grandparentEntries).toHaveLength(1); // tier-1 ancestor of parent, but NOT of child (tier 2 away, beyond maxTierDepth=1).
  });
});
