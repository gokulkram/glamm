import { prisma } from "@/lib/prisma";

export const SILVER_NINE_TIER_JOURNEY_RULE_CODE = "SILVER_NINE_TIER_JOURNEY";

type RuleConfig = {
  journeyDays: number;
  maxTierDepth: number;
  pointsPerRegistration: number;
};

const DEFAULT_CONFIG: RuleConfig = {
  journeyDays: 50,
  maxTierDepth: 9,
  pointsPerRegistration: 1,
};

function readConfig(config: unknown): RuleConfig {
  const c = (config as Partial<RuleConfig>) ?? {};
  return {
    journeyDays: c.journeyDays ?? DEFAULT_CONFIG.journeyDays,
    maxTierDepth: c.maxTierDepth ?? DEFAULT_CONFIG.maxTierDepth,
    pointsPerRegistration: c.pointsPerRegistration ?? DEFAULT_CONFIG.pointsPerRegistration,
  };
}

export function journeyEndDate(registeredAt: Date, journeyDays: number): Date {
  return new Date(registeredAt.getTime() + journeyDays * 24 * 60 * 60 * 1000);
}

/**
 * Awards Silver Points for the "50-day journey" per the
 * SILVER_NINE_TIER_JOURNEY reward rule — a no-op unless an admin has
 * enabled it with documented legal sign-off. Every new registration is a
 * "post": every ancestor up to `maxTierDepth` (9) rows above it — the
 * 19,683-slot, 9-tier structure described in the rule — earns 1 Silver
 * Point for it, but ONLY while that ancestor's own 50-day journey (from
 * their own registration date) hasn't ended yet. A single registration can
 * credit several ancestors at once, each with their own APPROVED ledger
 * entry, counting toward the balance immediately — by request, there is no
 * separate manual-approval step.
 * Never throws: a reward-bookkeeping failure must never break registration.
 */
export async function grantNineTierJourneySilverPoints(newPlacementId: string): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: SILVER_NINE_TIER_JOURNEY_RULE_CODE } });
    if (!rule?.isEnabled) return;
    const config = readConfig(rule.config);

    const newPlacement = await prisma.treePlacement.findUnique({
      where: { id: newPlacementId },
      select: { path: true },
    });
    if (!newPlacement) return;

    const pathSegments = newPlacement.path.split(".");
    const selfIndex = pathSegments.length - 1;

    const ancestorPlacementIds: string[] = [];
    for (let tier = 1; tier <= config.maxTierDepth; tier++) {
      const idx = selfIndex - tier;
      if (idx < 0) break;
      ancestorPlacementIds.push(pathSegments[idx]!);
    }
    if (ancestorPlacementIds.length === 0) return;

    const ancestors = await prisma.treePlacement.findMany({
      where: { id: { in: ancestorPlacementIds } },
      select: { userId: true, user: { select: { createdAt: true } } },
    });

    const now = Date.now();
    for (const ancestor of ancestors) {
      const deadline = journeyEndDate(ancestor.user.createdAt, config.journeyDays).getTime();
      if (now > deadline) continue; // this ancestor's 50-day journey has already ended.

      await prisma.silverPointLedger.create({
        data: {
          userId: ancestor.userId,
          points: config.pointsPerRegistration,
          reason: `New registration ("post") within your ${config.maxTierDepth}-tier journey structure.`,
          sourceType: "NINE_TIER_JOURNEY_POST",
          sourceId: newPlacementId,
          status: "APPROVED",
        },
      });
    }
  } catch (error) {
    console.error("grantNineTierJourneySilverPoints failed:", error);
  }
}
