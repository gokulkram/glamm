import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeReEntryAsNewRoot, placeReEntryUnderPlacement } from "@/lib/reentry/placement";
import {
  grantReEntryJourneyBonusPoints,
  BONUS_NINE_TIER_JOURNEY_RULE_CODE,
  REENTRY_JOURNEY_BONUS_SOURCE,
} from "@/lib/points/nine-tier-journey";
import {
  getTotalBonusPoints,
  getMainAccountBonusPointsByUser,
  getBonusPointsByAccount,
} from "@/lib/points/total-bonus";
import { markOrderPaid } from "@/lib/payments/activate-order";

const EMAIL_FILTER = "dph-vitest-reentry-bonus";
let counter = 0;

async function makeUser(tag: string) {
  counter += 1;
  return prisma.user.create({
    data: {
      memberId: `DPHRB${tag}${counter}`,
      name: tag,
      email: `${EMAIL_FILTER}-${tag}-${counter}@example.com`,
      mobile: `96${String(Date.now()).slice(-6)}${String(counter).padStart(2, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

async function makeOrder(userId: string, status: "PAID" | "CREATED" = "PAID") {
  counter += 1;
  return prisma.order.create({
    data: { orderNumber: `ORD-VITEST-RB-${Date.now()}-${counter}`, userId, amount: 300, purpose: "REGISTRATION_RE", status },
  });
}

/** A re-entry position owned by `userId`, under `parentId` (or a new root). */
async function position(userId: string, parentId: string | null, status: "PAID" | "CREATED" = "PAID") {
  const order = await makeOrder(userId, status);
  return parentId ? placeReEntryUnderPlacement(userId, order.id, parentId) : placeReEntryAsNewRoot(userId, order.id);
}

async function reEntryRows(sourceId: string) {
  return prisma.bonusPointLedger.findMany({ where: { sourceType: REENTRY_JOURNEY_BONUS_SOURCE, sourceId } });
}

describe("re-entry positions earn their own Bonus Points", () => {
  let originalRule: { isEnabled: boolean; config: unknown } | null = null;

  async function cleanup() {
    const where = { user: { email: { contains: EMAIL_FILTER } } };
    await prisma.bonusPointLedger.deleteMany({ where });
    await prisma.reEntryPlacement.deleteMany({ where });
    await prisma.invoice.deleteMany({ where: { order: where } });
    await prisma.order.deleteMany({ where });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(async () => {
    await cleanup();
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE } });
    originalRule = rule ? { isEnabled: rule.isEnabled, config: rule.config } : null;
    await prisma.rewardRule.upsert({
      where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE },
      update: { isEnabled: true, config: { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 } },
      create: {
        code: BONUS_NINE_TIER_JOURNEY_RULE_CODE,
        name: "test",
        description: "test",
        isEnabled: true,
        config: { journeyDays: 50, maxTierDepth: 9, pointsPerRegistration: 1 },
      },
    });
  });

  afterAll(async () => {
    await cleanup();
    if (originalRule) {
      await prisma.rewardRule.update({
        where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE },
        data: { isEnabled: originalRule.isEnabled, config: originalRule.config as object },
      });
    } else {
      await prisma.rewardRule.deleteMany({ where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE } });
    }
    await prisma.$disconnect();
  });

  it("credits each paid re-entry position above a paid post, tagged with that position", async () => {
    const a = await makeUser("A");
    const b = await makeUser("B");
    const c = await makeUser("C");
    const pa = await position(a.id, null);
    const pb = await position(b.id, pa.id);
    const pc = await position(c.id, pb.id);

    expect(await grantReEntryJourneyBonusPoints(pc.id)).toBe(2); // pb (tier 1) and pa (tier 2)
    const rows = await reEntryRows(pc.id);
    expect(rows.map((r) => [r.userId, r.reEntryPlacementId]).sort()).toEqual(
      [
        [a.id, pa.id],
        [b.id, pb.id],
      ].sort(),
    );
    expect(rows.every((r) => r.status === "APPROVED" && r.points === 1)).toBe(true);

    // Running it again (e.g. a retried payment webhook) adds nothing.
    expect(await grantReEntryJourneyBonusPoints(pc.id)).toBe(0);
  });

  it("counts re-entry points in Total Bonus Points but not in the main account's Bonus Points", async () => {
    const owner = await makeUser("OWN");
    const downline = await makeUser("DL");
    const ownerPos = await position(owner.id, null);
    const post = await position(downline.id, ownerPos.id);
    await prisma.bonusPointLedger.create({
      data: { userId: owner.id, points: 5, reason: "main", sourceType: "TEST_MAIN", status: "APPROVED" },
    });
    await grantReEntryJourneyBonusPoints(post.id);

    expect(await getTotalBonusPoints(owner.id)).toBe(6);
    expect((await getMainAccountBonusPointsByUser([owner.id])).get(owner.id)).toBe(5);
    const byAccount = await getBonusPointsByAccount(owner.id);
    expect(byAccount.map((r) => r.points)).toEqual([5, 1]);
    expect(byAccount[1]!.key).toBe(ownerPos.id);
  });

  it("pays nothing for an unpaid post, or to an unpaid position", async () => {
    const a = await makeUser("UA");
    const b = await makeUser("UB");
    const c = await makeUser("UC");
    const pa = await position(a.id, null);
    const pbUnpaid = await position(b.id, pa.id, "CREATED");
    const pcUnpaidPost = await position(c.id, pbUnpaid.id, "CREATED");
    expect(await grantReEntryJourneyBonusPoints(pcUnpaidPost.id)).toBe(0);

    await prisma.order.update({ where: { id: pcUnpaidPost.orderId }, data: { status: "PAID" } });
    await grantReEntryJourneyBonusPoints(pcUnpaidPost.id);
    // Only pa (paid) earns; the unpaid position in between doesn't.
    expect((await reEntryRows(pcUnpaidPost.id)).map((r) => r.reEntryPlacementId)).toEqual([pa.id]);
  });

  it("never credits a member for their own re-entry positions, or after a position's 50 days", async () => {
    const self = await makeUser("SELF");
    const old = await makeUser("OLD");
    const pOld = await position(old.id, null);
    await prisma.reEntryPlacement.update({
      where: { id: pOld.id },
      data: { createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000) },
    });
    const pSelf1 = await position(self.id, pOld.id);
    const pSelf2 = await position(self.id, pSelf1.id);
    expect(await grantReEntryJourneyBonusPoints(pSelf2.id)).toBe(0);
  });

  it("a Re-Registration payment credits the re-entry positions above it", async () => {
    const up = await makeUser("UP");
    const buyer = await makeUser("BUY");
    const upPos = await position(up.id, null);
    const buyerPos = await position(buyer.id, upPos.id, "CREATED");

    await markOrderPaid(buyerPos.orderId);
    expect((await reEntryRows(buyerPos.id)).map((r) => [r.userId, r.reEntryPlacementId])).toEqual([[up.id, upPos.id]]);
  });
});
