import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";
import { grantGoldenRowCompletionPoint, GOLDEN_ROW_COMPLETION_RULE_CODE } from "@/lib/points/golden-row-completion";

const EMAIL_FILTER = "dph-vitest-golden-row";

async function makeUser(memberId: string, email: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `95${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

async function setRuleEnabled(enabled: boolean) {
  await prisma.rewardRule.upsert({
    where: { code: GOLDEN_ROW_COMPLETION_RULE_CODE },
    update: { isEnabled: enabled },
    create: {
      code: GOLDEN_ROW_COMPLETION_RULE_CODE,
      name: "test",
      description: "test",
      isEnabled: enabled,
      config: { row: 9, positionsPerPoint: 3, nominalAmountInr: 100 },
    },
  });
}

describe("Golden row-9 completion rule", () => {
  let originalRuleState: boolean;

  async function cleanup() {
    await prisma.goldenPointLedger.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  }

  beforeAll(async () => {
    await cleanup();
    const existing = await prisma.rewardRule.findUnique({ where: { code: GOLDEN_ROW_COMPLETION_RULE_CODE } });
    originalRuleState = existing?.isEnabled ?? false;
  });

  afterAll(async () => {
    await cleanup();
    await setRuleEnabled(originalRuleState);
    await prisma.$disconnect();
  });

  /** Builds root -> single-child chain down to level 8, returning the level-8 user id (the "set of 3" parent). */
  async function buildChainToLevel8(prefix: string) {
    const root = await makeUser(`${prefix}ROOT`, `${EMAIL_FILTER}-${prefix}-root@example.com`);
    await placeAsNewRoot(root.id);

    let current = root;
    for (let level = 1; level <= 8; level++) {
      const next = await makeUser(`${prefix}L${level}`, `${EMAIL_FILTER}-${prefix}-l${level}@example.com`);
      await placeUnderSponsor(next.id, current.id);
      current = next;
    }
    return { root, level8Parent: current };
  }

  it("does nothing when the reward rule is disabled", async () => {
    await setRuleEnabled(false);
    const { level8Parent } = await buildChainToLevel8("off");

    for (let i = 1; i <= 3; i++) {
      const leaf = await makeUser(`OFFLEAF${i}`, `${EMAIL_FILTER}-off-leaf${i}@example.com`);
      const placement = await placeUnderSponsor(leaf.id, level8Parent.id);
      await grantGoldenRowCompletionPoint(placement.id);
    }

    const entries = await prisma.goldenPointLedger.findMany({ where: { user: { email: { contains: `${EMAIL_FILTER}-off` } } } });
    expect(entries).toHaveLength(0);
  });

  it("awards exactly 1 PENDING Golden Point to the entry 9 rows above, only when the 3rd position fills the set", async () => {
    await setRuleEnabled(true);
    const { root, level8Parent } = await buildChainToLevel8("on");

    const leaves = [];
    for (let i = 1; i <= 3; i++) {
      const leaf = await makeUser(`ONLEAF${i}`, `${EMAIL_FILTER}-on-leaf${i}@example.com`);
      leaves.push(leaf);
    }

    // 1st and 2nd leaf: set not complete yet — no point.
    const p1 = await placeUnderSponsor(leaves[0]!.id, level8Parent.id);
    await grantGoldenRowCompletionPoint(p1.id);
    let entries = await prisma.goldenPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(0);

    const p2 = await placeUnderSponsor(leaves[1]!.id, level8Parent.id);
    await grantGoldenRowCompletionPoint(p2.id);
    entries = await prisma.goldenPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(0);

    // 3rd leaf completes the set of 3 at row 9 — root (9 rows above) gets the point.
    const p3 = await placeUnderSponsor(leaves[2]!.id, level8Parent.id);
    await grantGoldenRowCompletionPoint(p3.id);
    entries = await prisma.goldenPointLedger.findMany({ where: { userId: root.id } });
    expect(entries).toHaveLength(1);
    expect(entries[0]?.points).toBe(1);
    expect(entries[0]?.status).toBe("APPROVED");
    expect(entries[0]?.level).toBe(9);
    expect(entries[0]?.sourceType).toBe("ROW_SET_COMPLETE");
    expect(Number(entries[0]?.amountInr)).toBe(100);
  });

  it("does nothing when the tree isn't deep enough for a row-9 ancestor to exist", async () => {
    await setRuleEnabled(true);

    const root = await makeUser("SHALLOWROOT", `${EMAIL_FILTER}-shallow-root@example.com`);
    await placeAsNewRoot(root.id);

    const leaves = [];
    for (let i = 1; i <= 3; i++) {
      leaves.push(await makeUser(`SHALLOWLEAF${i}`, `${EMAIL_FILTER}-shallow-leaf${i}@example.com`));
    }
    let lastPlacementId = "";
    for (const leaf of leaves) {
      const p = await placeUnderSponsor(leaf.id, root.id);
      lastPlacementId = p.id;
    }
    await grantGoldenRowCompletionPoint(lastPlacementId);

    const entries = await prisma.goldenPointLedger.findMany({ where: { user: { email: { contains: `${EMAIL_FILTER}-shallow` } } } });
    expect(entries).toHaveLength(0);
  });
});
