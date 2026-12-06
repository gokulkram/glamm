import { prisma } from "@/lib/prisma";

export const GOLDEN_ROW_COMPLETION_RULE_CODE = "GOLDEN_ROW_COMPLETION";

type RuleConfig = {
  row: number;
  positionsPerPoint: number;
  nominalAmountInr: number;
};

const DEFAULT_CONFIG: RuleConfig = {
  row: 9,
  positionsPerPoint: 3,
  nominalAmountInr: 100,
};

function readConfig(config: unknown): RuleConfig {
  const c = (config as Partial<RuleConfig>) ?? {};
  return {
    row: c.row ?? DEFAULT_CONFIG.row,
    positionsPerPoint: c.positionsPerPoint ?? DEFAULT_CONFIG.positionsPerPoint,
    nominalAmountInr: c.nominalAmountInr ?? DEFAULT_CONFIG.nominalAmountInr,
  };
}

/**
 * Awards a Golden Point per the GOLDEN_ROW_COMPLETION reward rule — a no-op
 * unless an admin has enabled it with documented legal sign-off. Row 9 below
 * an entry holds 3^9 = 19,683 positions, grouped into 6,561 sets of 3 (one
 * set per row-8 parent, since each parent has exactly 3 children). The
 * moment a set of 3 is completed, the entry exactly `row` levels above that
 * set (found by walking the materialized `path`) gets 1 APPROVED Golden
 * Point, counting toward the balance immediately — by request, there is no
 * separate manual-approval step.
 * Never throws: a reward-bookkeeping failure must never break registration.
 */
export async function grantGoldenRowCompletionPoint(newPlacementId: string): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: GOLDEN_ROW_COMPLETION_RULE_CODE } });
    if (!rule?.isEnabled) return;
    const config = readConfig(rule.config);

    const newPlacement = await prisma.treePlacement.findUnique({
      where: { id: newPlacementId },
      select: { parentId: true, path: true },
    });
    if (!newPlacement?.parentId) return; // Direct Entry root — no parent row to complete.

    const parent = await prisma.treePlacement.findUnique({
      where: { id: newPlacement.parentId },
      select: { children: { select: { id: true } } },
    });
    // Only fire the instant a set is COMPLETED (its 3rd position just filled), not on every placement in it.
    if (!parent || parent.children.length !== config.positionsPerPoint) return;

    // The qualifying ancestor sits exactly `row` levels above this placement in
    // its materialized path (root-to-self, one placement id per segment).
    const pathSegments = newPlacement.path.split(".");
    const ancestorIndex = pathSegments.length - 1 - config.row;
    if (ancestorIndex < 0) return; // Not deep enough in the tree for a qualifying ancestor to exist.

    const ancestorPlacementId = pathSegments[ancestorIndex]!;
    const ancestor = await prisma.treePlacement.findUnique({
      where: { id: ancestorPlacementId },
      select: { userId: true },
    });
    if (!ancestor) return;

    await prisma.goldenPointLedger.create({
      data: {
        userId: ancestor.userId,
        points: 1,
        amountInr: config.nominalAmountInr,
        level: config.row,
        reason: `A set of ${config.positionsPerPoint} registrations completed in row ${config.row} below your entry.`,
        sourceType: "ROW_SET_COMPLETE",
        sourceId: newPlacementId,
        status: "APPROVED",
      },
    });
  } catch (error) {
    console.error("grantGoldenRowCompletionPoint failed:", error);
  }
}
