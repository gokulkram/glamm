import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Benefit Achiever rules — the single source for the admin Benefit Achiever
 * pages, the member My Award page, and the 50-day result on profiles.
 *
 * A "star level" is the name of a tier, reached by having BOTH the Silver and
 * the Bonus Point totals shown (approved points, all time).
 */
export const STAR_TIERS = [
  { tier: 1, stars: 3, silver: 110, bonus: 110, giftInr: 500 },
  { tier: 2, stars: 5, silver: 800, bonus: 800, giftInr: 1000 },
  { tier: 3, stars: 6, silver: 2000, bonus: 2000, giftInr: 5000 },
  { tier: 4, stars: 8, silver: 25000, bonus: 25000, giftInr: 10000 },
] as const;
export type StarTier = (typeof STAR_TIERS)[number];

export const GOLDEN_POINT_VALUE_INR = 100;
/** A Golden Points payment can be recorded once the unpaid value is more than this. */
export const GOLDEN_PAYOUT_THRESHOLD_INR = 1000;

export const JOURNEY_DAYS = 50;
/**
 * Highest prize first. Points are those earned by the end of day 50 after registration.
 * `bonus` is Total Bonus Points: the main account plus every re-entry registration
 * (the journey query below sums all of the member's Bonus Point ledger rows).
 */
export const JOURNEY_PRIZES = [
  { stage: 1, silver: 29500, bonus: 30000, prize: "Car", valueInr: 850000 },
  { stage: 2, silver: 23000, bonus: 25000, prize: "Bike", valueInr: 150000 },
  { stage: 3, silver: 18000, bonus: 20000, prize: "Scooter", valueInr: 100000 },
  { stage: 4, silver: 13000, bonus: 15000, prize: "Mobile phone", valueInr: 50000 },
] as const;
export type JourneyPrize = (typeof JOURNEY_PRIZES)[number];

export const PAYOUT_KIND = { TIER_GIFT: "TIER_GIFT", GOLDEN: "GOLDEN_POINTS", JOURNEY: "JOURNEY_PRIZE" } as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export function highestStarTier(silver: number, bonus: number): StarTier | null {
  return [...STAR_TIERS].reverse().find((t) => silver >= t.silver && bonus >= t.bonus) ?? null;
}

export function journeyPrizeFor(silver: number, bonus: number): JourneyPrize | null {
  return JOURNEY_PRIZES.find((p) => silver >= p.silver && bonus >= p.bonus) ?? null;
}

export function journeyEnd(registeredAt: Date) {
  return new Date(registeredAt.getTime() + JOURNEY_DAYS * DAY_MS);
}

export const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

type Totals = { silver: number; bonus: number; golden: number };

/** Approved all-time Silver / Bonus / Golden totals for every member and customer with any points. */
export async function getAllPointTotals(): Promise<Map<string, Totals>> {
  const [silver, bonus, golden] = await Promise.all([
    prisma.silverPointLedger.groupBy({ by: ["userId"], where: { status: "APPROVED" }, _sum: { points: true } }),
    prisma.bonusPointLedger.groupBy({ by: ["userId"], where: { status: "APPROVED" }, _sum: { points: true } }),
    prisma.goldenPointLedger.groupBy({ by: ["userId"], where: { status: "APPROVED" }, _sum: { points: true } }),
  ]);
  const map = new Map<string, Totals>();
  const get = (id: string) => map.get(id) ?? map.set(id, { silver: 0, bonus: 0, golden: 0 }).get(id)!;
  for (const r of silver) get(r.userId).silver = r._sum.points ?? 0;
  for (const r of bonus) get(r.userId).bonus = r._sum.points ?? 0;
  for (const r of golden) get(r.userId).golden = r._sum.points ?? 0;
  return map;
}

export type JourneyResult = {
  userId: string;
  registeredAt: Date;
  endsAt: Date;
  ended: boolean;
  silver: number;
  bonus: number;
  prize: JourneyPrize | null;
  /** When the final result was locked (only once the 50 days are over). */
  recordedAt: Date | null;
};

/**
 * Each user's 50-day journey result: Silver and Bonus Points earned by the end
 * of their 50th day (approved entries dated within the window).
 *
 * While the 50 days are running it's calculated live ("so far"). The first time
 * it's read after day 50, the result is recorded in JourneySnapshot and from then
 * on that recorded result is returned unchanged — later reversals or back-dated
 * credits never alter a finished journey. Pass userIds to limit it; otherwise
 * every member/customer whose journey has ended.
 */
export async function getJourneyResults(userIds?: string[]): Promise<JourneyResult[]> {
  const live = await calculateJourneyResults(userIds);
  const ended = live.filter((r) => r.ended);
  if (ended.length === 0) return live;

  // Record any finished journey that hasn't been recorded yet, then read the recorded results.
  const existing = await prisma.journeySnapshot.findMany({ where: { userId: { in: ended.map((r) => r.userId) } } });
  const recorded = new Set(existing.map((s) => s.userId));
  const toRecord = ended.filter((r) => !recorded.has(r.userId));
  if (toRecord.length) {
    await prisma.journeySnapshot.createMany({
      data: toRecord.map((r) => ({
        userId: r.userId,
        registeredAt: r.registeredAt,
        endsAt: r.endsAt,
        silver: r.silver,
        bonus: r.bonus,
        prizeStage: r.prize?.stage ?? null,
      })),
      skipDuplicates: true,
    });
  }
  const snapshots = toRecord.length
    ? await prisma.journeySnapshot.findMany({ where: { userId: { in: ended.map((r) => r.userId) } } })
    : existing;
  const byUser = new Map(snapshots.map((s) => [s.userId, s]));

  return live.map((r) => {
    const s = r.ended ? byUser.get(r.userId) : undefined;
    if (!s) return r;
    return {
      ...r,
      silver: s.silver,
      bonus: s.bonus,
      prize: s.prizeStage === null ? null : JOURNEY_PRIZES.find((p) => p.stage === s.prizeStage) ?? null,
      recordedAt: s.recordedAt,
    };
  });
}

/** Live calculation from the point ledgers (used until a journey's result is recorded). */
async function calculateJourneyResults(userIds?: string[]): Promise<JourneyResult[]> {
  const interval = Prisma.raw(`INTERVAL '${JOURNEY_DAYS} days'`);
  const userFilter = userIds?.length
    ? Prisma.sql`u."id" IN (${Prisma.join(userIds)})`
    : Prisma.sql`u."role" IN ('MEMBER', 'CUSTOMER') AND u."createdAt" + ${interval} < NOW()`;

  const rows = await prisma.$queryRaw<{ id: string; createdAt: Date; silver: bigint | null; bonus: bigint | null }[]>`
    SELECT u."id", u."createdAt",
      (SELECT SUM(s."points") FROM "SilverPointLedger" s
        WHERE s."userId" = u."id" AND s."status" = 'APPROVED' AND s."createdAt" <= u."createdAt" + ${interval}) AS silver,
      (SELECT SUM(b."points") FROM "BonusPointLedger" b
        WHERE b."userId" = u."id" AND b."status" = 'APPROVED' AND b."createdAt" <= u."createdAt" + ${interval}) AS bonus
    FROM "User" u
    WHERE ${userFilter}
  `;
  const now = Date.now();
  return rows.map((r) => {
    const silver = Number(r.silver ?? 0);
    const bonus = Number(r.bonus ?? 0);
    const endsAt = journeyEnd(r.createdAt);
    return {
      userId: r.id,
      registeredAt: r.createdAt,
      endsAt,
      ended: endsAt.getTime() < now,
      silver,
      bonus,
      prize: journeyPrizeFor(silver, bonus),
      recordedAt: null,
    };
  });
}

export async function getJourneyResult(userId: string): Promise<JourneyResult | null> {
  const [r] = await getJourneyResults([userId]);
  return r ?? null;
}
