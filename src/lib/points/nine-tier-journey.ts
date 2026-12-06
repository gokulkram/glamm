import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const SILVER_NINE_TIER_JOURNEY_RULE_CODE = "SILVER_NINE_TIER_JOURNEY";
export const BONUS_NINE_TIER_JOURNEY_RULE_CODE = "BONUS_NINE_TIER_JOURNEY";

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
 * Walks up to `maxTierDepth` ancestors above a new placement (via its
 * dot-separated tree path) and returns only the ones whose own `journeyDays`
 * window (from their registration date) hasn't ended yet — the shared
 * eligibility check behind both the Silver and Bonus Points versions of the
 * "9-tier journey" rule below.
 */
async function getEligibleJourneyAncestors(newPlacementId: string, config: RuleConfig, asOf: number = Date.now()) {
  const newPlacement = await prisma.treePlacement.findUnique({
    where: { id: newPlacementId },
    select: { path: true },
  });
  if (!newPlacement) return [];

  const pathSegments = newPlacement.path.split(".");
  const selfIndex = pathSegments.length - 1;

  const ancestorPlacementIds: string[] = [];
  for (let tier = 1; tier <= config.maxTierDepth; tier++) {
    const idx = selfIndex - tier;
    if (idx < 0) break;
    ancestorPlacementIds.push(pathSegments[idx]!);
  }
  if (ancestorPlacementIds.length === 0) return [];

  const ancestors = await prisma.treePlacement.findMany({
    where: { id: { in: ancestorPlacementIds } },
    select: { userId: true, user: { select: { createdAt: true } } },
  });

  return ancestors.filter(
    (ancestor) => asOf <= journeyEndDate(ancestor.user.createdAt, config.journeyDays).getTime(),
  );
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

    const eligibleAncestors = await getEligibleJourneyAncestors(newPlacementId, config);
    for (const ancestor of eligibleAncestors) {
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

export type SilverJourneyBackfillResult = {
  placementsChecked: number;
  entriesToCreate: number;
  alreadyAwarded: number;
  pointsByUser: Map<string, number>;
};

/**
 * One-off catch-up for SILVER_NINE_TIER_JOURNEY after it's switched on: replays
 * every past registration placed before `before` (the moment the rule was
 * enabled) exactly as grantNineTierJourneySilverPoints would have at the time —
 * judged against each ancestor's own 50-day window as it stood then — and dates
 * each new entry at the original registration time so 50-day totals stay right.
 * Skips any ancestor already credited for that placement, so it's safe to re-run.
 * With apply=false it only reports what it would do.
 */
export async function backfillNineTierJourneySilverPoints(opts: {
  before: Date;
  apply: boolean;
  /** Limit to these placements (used by tests); omit for every past registration. */
  placementIds?: string[];
}): Promise<SilverJourneyBackfillResult> {
  const rule = await prisma.rewardRule.findUnique({ where: { code: SILVER_NINE_TIER_JOURNEY_RULE_CODE } });
  if (!rule?.isEnabled) throw new Error("SILVER_NINE_TIER_JOURNEY is not enabled — enable it before backfilling.");
  const config = readConfig(rule.config);

  const placements = await prisma.treePlacement.findMany({
    where: {
      parentId: { not: null },
      createdAt: { lt: opts.before },
      ...(opts.placementIds ? { id: { in: opts.placementIds } } : {}),
    },
    select: { id: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  const existing = new Set(
    (
      await prisma.silverPointLedger.findMany({
        where: { sourceType: "NINE_TIER_JOURNEY_POST" },
        select: { userId: true, sourceId: true },
      })
    ).map((e) => `${e.userId}:${e.sourceId}`),
  );

  const toCreate: Prisma.SilverPointLedgerCreateManyInput[] = [];
  const pointsByUser = new Map<string, number>();
  let alreadyAwarded = 0;

  for (const placement of placements) {
    const ancestors = await getEligibleJourneyAncestors(placement.id, config, placement.createdAt.getTime());
    for (const ancestor of ancestors) {
      if (existing.has(`${ancestor.userId}:${placement.id}`)) {
        alreadyAwarded++;
        continue;
      }
      toCreate.push({
        userId: ancestor.userId,
        points: config.pointsPerRegistration,
        reason: `New registration ("post") within your ${config.maxTierDepth}-tier journey structure.`,
        sourceType: "NINE_TIER_JOURNEY_POST",
        sourceId: placement.id,
        status: "APPROVED",
        createdAt: placement.createdAt,
      });
      pointsByUser.set(ancestor.userId, (pointsByUser.get(ancestor.userId) ?? 0) + config.pointsPerRegistration);
    }
  }

  if (opts.apply && toCreate.length) {
    await prisma.silverPointLedger.createMany({ data: toCreate });
  }

  return { placementsChecked: placements.length, entriesToCreate: toCreate.length, alreadyAwarded, pointsByUser };
}

/**
 * Same "9-tier journey" structure and eligibility rule as
 * grantNineTierJourneySilverPoints above, but awards Bonus Points under the
 * separate BONUS_NINE_TIER_JOURNEY reward rule — its own independent
 * on/off switch, so an admin can run the Silver and Bonus versions
 * independently rather than one implying the other.
 *
 * `asOf` defaults to now (the real call site, fired once at the moment of a
 * real new registration) but can be passed an earlier date to replay a
 * historical placement as of its own creation time — used by the one-off
 * backfill script so a past post is judged against each ancestor's journey
 * window as it stood back then, not against today's date.
 */
export async function grantNineTierJourneyBonusPoints(newPlacementId: string, asOf: Date = new Date()): Promise<void> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE } });
    if (!rule?.isEnabled) return;
    const config = readConfig(rule.config);

    const eligibleAncestors = await getEligibleJourneyAncestors(newPlacementId, config, asOf.getTime());
    for (const ancestor of eligibleAncestors) {
      await prisma.bonusPointLedger.create({
        data: {
          userId: ancestor.userId,
          points: config.pointsPerRegistration,
          reason: `New registration ("post") within your ${config.maxTierDepth}-tier journey structure.`,
          sourceType: "NINE_TIER_JOURNEY_BONUS_POST",
          sourceId: newPlacementId,
          status: "APPROVED",
        },
      });
    }
  } catch (error) {
    console.error("grantNineTierJourneyBonusPoints failed:", error);
  }
}

export const REENTRY_JOURNEY_BONUS_SOURCE = "REENTRY_JOURNEY_BONUS_POST";

/**
 * The re-entry version of the 9-tier Bonus Points rule. Each re-entry position
 * (Re-Registration) is an account of its own with its own legs, so a newly
 * PAID re-entry position is a "post" for up to `maxTierDepth` re-entry
 * positions above it in the re-entry tree. Each of those earns
 * `pointsPerRegistration` Bonus Points — credited to its owner, tagged with
 * that position's id (BonusPointLedger.reEntryPlacementId) — while that
 * position's own `journeyDays` window (from when it was registered) is open.
 *
 * Same switch and settings as the main tree (BONUS_NINE_TIER_JOURNEY). Only
 * paid positions earn or count as posts, and a member never earns from their
 * own re-entry positions stacked under each other. Idempotent per
 * (post, earning position), so it's safe to run again (see the backfill below).
 * Never throws: a reward-bookkeeping failure must never break payment handling.
 */
export async function grantReEntryJourneyBonusPoints(newReEntryPlacementId: string, asOf?: Date): Promise<number> {
  try {
    const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE } });
    if (!rule?.isEnabled) return 0;
    const config = readConfig(rule.config);
    const rows = await reEntryJourneyEntries(newReEntryPlacementId, config, asOf);
    if (rows.length) await prisma.bonusPointLedger.createMany({ data: rows });
    return rows.length;
  } catch (error) {
    console.error("grantReEntryJourneyBonusPoints failed:", error);
    return 0;
  }
}

/** The ledger rows a paid re-entry post should create that don't exist yet. */
async function reEntryJourneyEntries(
  newReEntryPlacementId: string,
  config: RuleConfig,
  asOf?: Date,
): Promise<Prisma.BonusPointLedgerCreateManyInput[]> {
  const post = await prisma.reEntryPlacement.findUnique({
    where: { id: newReEntryPlacementId },
    select: { id: true, userId: true, path: true, createdAt: true, order: { select: { status: true } } },
  });
  if (!post || post.order.status !== "PAID") return [];
  const when = (asOf ?? new Date()).getTime();

  const segments = post.path.split(".");
  const ancestorIds: string[] = [];
  for (let tier = 1; tier <= config.maxTierDepth; tier++) {
    const idx = segments.length - 1 - tier;
    if (idx < 0) break;
    ancestorIds.push(segments[idx]!);
  }
  if (ancestorIds.length === 0) return [];

  const [ancestors, already] = await Promise.all([
    prisma.reEntryPlacement.findMany({
      where: { id: { in: ancestorIds } },
      select: { id: true, userId: true, createdAt: true, order: { select: { status: true } } },
    }),
    prisma.bonusPointLedger.findMany({
      where: { sourceType: REENTRY_JOURNEY_BONUS_SOURCE, sourceId: post.id },
      select: { reEntryPlacementId: true },
    }),
  ]);
  const credited = new Set(already.map((e) => e.reEntryPlacementId));

  return ancestors
    .filter(
      (a) =>
        a.order.status === "PAID" &&
        a.userId !== post.userId &&
        !credited.has(a.id) &&
        when <= journeyEndDate(a.createdAt, config.journeyDays).getTime(),
    )
    .map((a) => ({
      userId: a.userId,
      reEntryPlacementId: a.id,
      points: config.pointsPerRegistration,
      reason: `New registration ("post") in the legs of your re-entry position.`,
      sourceType: REENTRY_JOURNEY_BONUS_SOURCE,
      sourceId: post.id,
      status: "APPROVED" as const,
      createdAt: asOf ?? new Date(),
    }));
}

/**
 * One-off catch-up for re-entry positions paid before re-entry bonus points
 * existed: replays every paid re-entry position (oldest first) as of its own
 * registration time, exactly as grantReEntryJourneyBonusPoints would have then.
 * Safe to re-run — anything already credited is skipped. apply=false only reports.
 */
export async function backfillReEntryJourneyBonusPoints(opts: { apply: boolean }) {
  const rule = await prisma.rewardRule.findUnique({ where: { code: BONUS_NINE_TIER_JOURNEY_RULE_CODE } });
  if (!rule?.isEnabled) throw new Error("BONUS_NINE_TIER_JOURNEY is not enabled — nothing to backfill.");
  const config = readConfig(rule.config);

  const posts = await prisma.reEntryPlacement.findMany({
    where: { parentId: { not: null }, order: { status: "PAID" } },
    select: { id: true, createdAt: true },
    orderBy: { createdAt: "asc" },
  });
  const rows: Prisma.BonusPointLedgerCreateManyInput[] = [];
  for (const p of posts) rows.push(...(await reEntryJourneyEntries(p.id, config, p.createdAt)));
  if (opts.apply && rows.length) await prisma.bonusPointLedger.createMany({ data: rows });
  return { postsChecked: posts.length, entries: rows };
}
