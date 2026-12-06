import { prisma } from "@/lib/prisma";

export const SILVER_DIRECT_REGISTRATION_RULE_CODE = "SILVER_DIRECT_REGISTRATION";

type RuleConfig = {
  pointsPerDirectRegistration: number;
  completionBonusPoints: number;
  completionStars: number;
};

const DEFAULT_CONFIG: RuleConfig = {
  pointsPerDirectRegistration: 1,
  completionBonusPoints: 3,
  completionStars: 1,
};

function readConfig(config: unknown): RuleConfig {
  const c = (config as Partial<RuleConfig>) ?? {};
  return {
    pointsPerDirectRegistration: c.pointsPerDirectRegistration ?? DEFAULT_CONFIG.pointsPerDirectRegistration,
    completionBonusPoints: c.completionBonusPoints ?? DEFAULT_CONFIG.completionBonusPoints,
    completionStars: c.completionStars ?? DEFAULT_CONFIG.completionStars,
  };
}

/**
 * Awards Silver Points for a newly filled direct slot (one of a member's own
 * 3 direct positions, not a spillover placement further down their tree),
 * per the SILVER_DIRECT_REGISTRATION reward rule — a no-op unless an admin
 * has enabled that rule with documented legal sign-off. When the 3rd direct
 * slot fills, a completion bonus is also recorded. Entries are created
 * APPROVED and count toward the balance immediately — by request, there is
 * no separate manual-approval step.
 * Never throws: a reward-bookkeeping failure must never break registration.
 */
export async function grantDirectRegistrationSilverPoints(newPlacementId: string): Promise<void> {
  try {
    const placement = await prisma.treePlacement.findUnique({
      where: { id: newPlacementId },
      select: { parentId: true },
    });
    if (!placement?.parentId) return; // Direct Entry root — no direct slot was filled.

    const rule = await prisma.rewardRule.findUnique({ where: { code: SILVER_DIRECT_REGISTRATION_RULE_CODE } });
    if (!rule?.isEnabled) return;
    const config = readConfig(rule.config);

    const parent = await prisma.treePlacement.findUnique({
      where: { id: placement.parentId },
      select: { userId: true, children: { select: { id: true } } },
    });
    if (!parent) return;

    await prisma.silverPointLedger.create({
      data: {
        userId: parent.userId,
        points: config.pointsPerDirectRegistration,
        reason: "New registration filled a direct slot under your account.",
        sourceType: "DIRECT_REGISTRATION",
        sourceId: newPlacementId,
        status: "APPROVED",
      },
    });

    if (parent.children.length === 3) {
      await prisma.silverPointLedger.create({
        data: {
          userId: parent.userId,
          points: config.completionBonusPoints,
          reason: `All 3 direct slots filled — ${config.completionStars} star position awarded.`,
          sourceType: "DIRECT_SLOTS_COMPLETE",
          sourceId: newPlacementId,
          status: "APPROVED",
        },
      });
    }
  } catch (error) {
    console.error("grantDirectRegistrationSilverPoints failed:", error);
  }
}

/**
 * Non-monetary "star" count: how many times this member has completed all 3
 * of their own direct slots (in practice 0 or 1, since each slot fills only
 * once). Only counts APPROVED entries — an admin must sign off before a
 * star shows on a member's dashboard, same as any other point.
 */
export async function getDirectCompletionStars(userId: string): Promise<number> {
  return prisma.silverPointLedger.count({
    where: { userId, sourceType: "DIRECT_SLOTS_COMPLETE", status: "APPROVED" },
  });
}

export function formatStarLabel(stars: number): string {
  return stars === 0 ? "No Star" : `${stars} Star${stars > 1 ? "s" : ""}`;
}
