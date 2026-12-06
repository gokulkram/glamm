import { prisma } from "@/lib/prisma";
import { getMainAccountBonusPointsByUser, getTotalBonusPointsByUser } from "@/lib/points/total-bonus";

export type LevelChartRow = {
  level: number;
  userId: string;
  memberId: string;
  name: string;
  /** null when the member hides their photo from others' Level Charts (a generic avatar is shown). */
  photoUrl: string | null;
  city: string | null;
  /** null when the member hides their mobile number from others' Level Charts. */
  mobile: string | null;
  /** Approved silver points (same total as the member's dashboard card). */
  silverPoints: number;
  /** Approved bonus points earned by the main account (not re-entry positions). */
  bonusPoints: number;
  /** Bonus points summed across the member's main account and all re-entry positions (see getTotalBonusPointsByUser). */
  totalBonusPoints: number;
};

type ChainUser = {
  id: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  mobile: string;
  profile: { city: string | null; showPhotoInLevelChart: boolean; showMobileInLevelChart: boolean } | null;
  treePlacement: { parentId: string | null } | null;
};

const CHAIN_INCLUDE = {
  profile: { select: { city: true, showPhotoInLevelChart: true, showMobileInLevelChart: true } },
  treePlacement: { select: { parentId: true } },
} as const;

/**
 * `isViewer` is the row of the member looking at the chart: they always see their
 * own photo and mobile. Every other row follows that member's Level Chart privacy
 * settings (My Profile → Setting), which default to shown.
 */
function toRow(user: ChainUser, level: number, isViewer = false): LevelChartRow {
  const showPhoto = isViewer || user.profile?.showPhotoInLevelChart !== false;
  const showMobile = isViewer || user.profile?.showMobileInLevelChart !== false;
  return {
    level,
    userId: user.id,
    memberId: user.memberId,
    name: user.name,
    photoUrl: showPhoto ? user.photoUrl : null,
    city: user.profile?.city ?? null,
    mobile: showMobile ? user.mobile : null,
    silverPoints: 0,
    bonusPoints: 0,
    totalBonusPoints: 0,
  };
}

/** Fills in each row's approved silver, bonus and total bonus points (a few queries for the whole chain). */
async function attachPoints(chain: (LevelChartRow | null)[]): Promise<void> {
  const userIds = chain.flatMap((r) => (r ? [r.userId] : []));
  if (userIds.length === 0) return;
  const where = { userId: { in: userIds }, status: "APPROVED" as const };
  const [silver, bonusBy, totalBonusBy] = await Promise.all([
    prisma.silverPointLedger.groupBy({ by: ["userId"], where, _sum: { points: true } }),
    getMainAccountBonusPointsByUser(userIds),
    getTotalBonusPointsByUser(userIds),
  ]);
  const silverBy = new Map(silver.map((s) => [s.userId, s._sum.points ?? 0]));
  for (const row of chain) {
    if (!row) continue;
    row.silverPoints = silverBy.get(row.userId) ?? 0;
    row.bonusPoints = bonusBy.get(row.userId) ?? 0;
    row.totalBonusPoints = totalBonusBy.get(row.userId) ?? 0;
  }
}

/**
 * A 9-row "who introduced whom" chain anchored on `subjectUserId` at level
 * 9, walking upward through sponsors to level 1 (or until the chain runs
 * out, e.g. a Direct Entry member with no sponsor). Uses the subject's own
 * most recent Registration.sponsorId for the very first hop up — this is
 * what lets the chart work for customers too, who have no tree placement —
 * then TreePlacement.parent for every hop after that, since every sponsor
 * from that point on is a member with a placement.
 */
export async function getApplicationLevelChart(subjectUserId: string): Promise<(LevelChartRow | null)[]> {
  const chain: (LevelChartRow | null)[] = new Array(9).fill(null);

  const subject = await prisma.user.findUnique({
    where: { id: subjectUserId },
    select: { id: true, memberId: true, name: true, photoUrl: true, mobile: true, ...CHAIN_INCLUDE },
  });
  if (!subject) return chain;

  // The chart is only ever shown to its subject (dashboard Level Chart, and the
  // member's own registration order), so level 9 is the viewer's own row.
  chain[8] = toRow(subject, 9, true);

  let current: ChainUser = subject;
  let isFirstHop = true;

  for (let level = 8; level >= 1; level--) {
    let next: ChainUser | null = null;

    if (current.treePlacement?.parentId) {
      const parentPlacement = await prisma.treePlacement.findUnique({
        where: { id: current.treePlacement.parentId },
        select: { user: { select: { id: true, memberId: true, name: true, photoUrl: true, mobile: true, ...CHAIN_INCLUDE } } },
      });
      next = parentPlacement?.user ?? null;
    } else if (isFirstHop && !current.treePlacement) {
      // The subject has no tree placement at all (a customer created via
      // Member-Created registration) — the only way "up" is who created them.
      const registration = await prisma.registration.findFirst({
        where: { userId: current.id },
        orderBy: { createdAt: "desc" },
        select: { sponsorId: true },
      });
      if (registration?.sponsorId) {
        next = await prisma.user.findUnique({
          where: { id: registration.sponsorId },
          select: { id: true, memberId: true, name: true, photoUrl: true, mobile: true, ...CHAIN_INCLUDE },
        });
      }
    }

    isFirstHop = false;
    if (!next) break;

    chain[level - 1] = toRow(next, level);
    current = next;
  }

  await attachPoints(chain);
  return chain;
}
