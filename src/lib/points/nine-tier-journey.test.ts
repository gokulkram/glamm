import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import {
  grantNineTierJourneySilverPoints,
  grantNineTierJourneyBonusPoints,
  backfillNineTierJourneySilverPoints,
  SILVER_NINE_TIER_JOURNEY_RULE_CODE,
  BONUS_NINE_TIER_JOURNEY_RULE_CODE,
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

async function setRuleEnabled(code: string, enabled: boolean, config?: object) {
  await prisma.rewardRule.upsert({
    where: { code },
    update: { isEnabled: enabled, ...(config ? { config } : {}) },
    create: {
      code,
      name: "test",
      description: "test",
      isEnabled: enabled,
      config: config ?? { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 },
    },
  });
}

describe("9-tier journey rule", () => {
  let originalSilverRule: { isEnabled: boolean; config: unknown } | null;
  let originalBonusRule: { isEnabled: boolean; config: unknown } | null;

  async function cleanup() {
    await prisma.silverPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(async () => {
    await cleanup();
    const existingSilver = await prisma.rewardRule.findUnique({ where: { code: SILVER_NINE_TIER_JOURNEY_RULE_CODE } });
    originalSilverRule = existingSilver ? { isEnabled: existingSilver.isEnabled, config: existingSilver.config } : null;
    const existingBonus = await prisma.rewardRule.findUnique({ where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE } });
    originalBonusRule = existingBonus ? { isEnabled: existingBonus.isEnabled, config: existingBonus.config } : null;
  });

  afterAll(async () => {
    await cleanup();
    if (originalSilverRule) {
      await setRuleEnabled(SILVER_NINE_TIER_JOURNEY_RULE_CODE, originalSilverRule.isEnabled, originalSilverRule.config as object);
    }
    if (originalBonusRule) {
      await setRuleEnabled(BONUS_NINE_TIER_JOURNEY_RULE_CODE, originalBonusRule.isEnabled, originalBonusRule.config as object);
    }
    await prisma.$disconnect();
  });

  it("silver: does nothing when the rule is disabled", async () => {
    await setRuleEnabled(SILVER_NINE_TIER_JOURNEY_RULE_CODE, false);

    const root = await makeUser("JRNYOFFROOT", `${EMAIL_FILTER}-off-root@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("JRNYOFFCH", `${EMAIL_FILTER}-off-child@example.com`);
    const placement = await placeUnderSponsor(child.id, root.id);

    await grantNineTierJourneySilverPoints(placement.id);

    const entries = await prisma.silverPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(0);
  });

  it("silver: awards a point to every ancestor within maxTierDepth whose own journey hasn't ended", async () => {
    await setRuleEnabled(SILVER_NINE_TIER_JOURNEY_RULE_CODE, true, { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 });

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

  it("silver: does not award a point to an ancestor whose own 50-day journey has already ended", async () => {
    await setRuleEnabled(SILVER_NINE_TIER_JOURNEY_RULE_CODE, true, { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 });

    const longAgo = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000); // registered 100 days ago.
    const expiredRoot = await makeUser("JRNYEXPIRED", `${EMAIL_FILTER}-expired@example.com`, longAgo);
    await placeAsNewRoot(expiredRoot.id);

    const child = await makeUser("JRNYEXPCHILD", `${EMAIL_FILTER}-expchild@example.com`);
    const placement = await placeUnderSponsor(child.id, expiredRoot.id);
    await grantNineTierJourneySilverPoints(placement.id);

    const entries = await prisma.silverPointLedger.findMany({ where: { userId: expiredRoot.id } });
    expect(entries).toHaveLength(0);
  });

  it("silver: only credits ancestors up to maxTierDepth away, not further", async () => {
    await setRuleEnabled(SILVER_NINE_TIER_JOURNEY_RULE_CODE, true, { journeyDays: 50, maxTierDepth: 1, pointsPerRegistration: 1 });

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

  it("bonus: does nothing when the rule is disabled", async () => {
    await setRuleEnabled(BONUS_NINE_TIER_JOURNEY_RULE_CODE, false);

    const root = await makeUser("JRNYBOFFROOT", `${EMAIL_FILTER}-boff-root@example.com`);
    await placeAsNewRoot(root.id);
    const child = await makeUser("JRNYBOFFCH", `${EMAIL_FILTER}-boff-child@example.com`);
    const placement = await placeUnderSponsor(child.id, root.id);

    await grantNineTierJourneyBonusPoints(placement.id);

    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(0);
  });

  it("bonus: awards a point to every ancestor within maxTierDepth whose own journey hasn't ended, independently of the Silver switch", async () => {
    await setRuleEnabled(SILVER_NINE_TIER_JOURNEY_RULE_CODE, false);
    await setRuleEnabled(BONUS_NINE_TIER_JOURNEY_RULE_CODE, true, { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 });

    const root1 = await makeUser("JRNYBROOT1", `${EMAIL_FILTER}-broot1@example.com`);
    await placeAsNewRoot(root1.id);
    const root2 = await makeUser("JRNYBROOT2", `${EMAIL_FILTER}-broot2@example.com`);
    const p2 = await placeUnderSponsor(root2.id, root1.id);
    await grantNineTierJourneyBonusPoints(p2.id); // root2 is a "post" for root1.

    const leaf = await makeUser("JRNYBLEAF", `${EMAIL_FILTER}-bleaf@example.com`);
    const p3 = await placeUnderSponsor(leaf.id, root2.id);
    await grantNineTierJourneyBonusPoints(p3.id); // leaf is a "post" for both root2 (tier 1) and root1 (tier 2).

    const root1Entries = await prisma.bonusPointLedger.findMany({ where: { userId: root1.id } });
    const root1SilverEntries = await prisma.silverPointLedger.findMany({ where: { userId: root1.id } });
    expect(root1Entries).toHaveLength(2); // root2's registration + leaf's registration.
    expect(root1Entries.every((e) => e.status === "APPROVED" && e.sourceType === "NINE_TIER_JOURNEY_BONUS_POST")).toBe(true);
    expect(root1SilverEntries).toHaveLength(0); // Silver switch is off — confirms the two rules are independent.
  });

  it("bonus: does not award a point to an ancestor whose own 50-day journey has already ended", async () => {
    await setRuleEnabled(BONUS_NINE_TIER_JOURNEY_RULE_CODE, true, { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 });

    const longAgo = new Date(Date.now() - 100 * 24 * 60 * 60 * 1000); // registered 100 days ago.
    const expiredRoot = await makeUser("JRNYBOEXPRT", `${EMAIL_FILTER}-boexpired@example.com`, longAgo);
    await placeAsNewRoot(expiredRoot.id);

    const child = await makeUser("JRNYBOEXPCD", `${EMAIL_FILTER}-boexpchild@example.com`);
    const placement = await placeUnderSponsor(child.id, expiredRoot.id);
    await grantNineTierJourneyBonusPoints(placement.id);

    const entries = await prisma.bonusPointLedger.findMany({ where: { userId: expiredRoot.id } });
    expect(entries).toHaveLength(0);
  });

  it("silver backfill: credits past posts within each ancestor's 50-day window, dated at the original registration, once", async () => {
    await setRuleEnabled(SILVER_NINE_TIER_JOURNEY_RULE_CODE, true, { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 });
    const DAY = 24 * 60 * 60 * 1000;

    // Inside the window: root registered 10 days ago, child placed 5 days ago.
    const root = await makeUser("JRNYBFROOT", `${EMAIL_FILTER}-bf-root@example.com`, new Date(Date.now() - 10 * DAY));
    await placeAsNewRoot(root.id);
    const child = await makeUser("JRNYBFCHILD", `${EMAIL_FILTER}-bf-child@example.com`);
    const pChild = await placeUnderSponsor(child.id, root.id);
    const placedAt = new Date(Date.now() - 5 * DAY);
    await prisma.treePlacement.update({ where: { id: pChild.id }, data: { createdAt: placedAt } });

    // Outside the window: root registered 100 days ago, child placed 60 days after it.
    const oldRoot = await makeUser("JRNYBFOLD", `${EMAIL_FILTER}-bf-old@example.com`, new Date(Date.now() - 100 * DAY));
    await placeAsNewRoot(oldRoot.id);
    const lateChild = await makeUser("JRNYBFLATE", `${EMAIL_FILTER}-bf-late@example.com`);
    const pLate = await placeUnderSponsor(lateChild.id, oldRoot.id);
    await prisma.treePlacement.update({ where: { id: pLate.id }, data: { createdAt: new Date(Date.now() - 40 * DAY) } });

    const scope = { before: new Date(), placementIds: [pChild.id, pLate.id] };

    const dryRun = await backfillNineTierJourneySilverPoints({ ...scope, apply: false });
    expect(dryRun.entriesToCreate).toBe(1);
    expect(await prisma.silverPointLedger.count({ where: { userId: root.id } })).toBe(0); // dry run writes nothing

    const applied = await backfillNineTierJourneySilverPoints({ ...scope, apply: true });
    expect(applied.entriesToCreate).toBe(1);
    const entries = await prisma.silverPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(1);
    expect(entries[0]!.createdAt.getTime()).toBe(placedAt.getTime());
    expect(await prisma.silverPointLedger.count({ where: { userId: oldRoot.id } })).toBe(0);

    const again = await backfillNineTierJourneySilverPoints({ ...scope, apply: true });
    expect(again.entriesToCreate).toBe(0);
    expect(again.alreadyAwarded).toBe(1);
  });
});
