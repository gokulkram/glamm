import { prisma } from "@/lib/prisma";

export type LevelChartRow = {
  level: number;
  memberId: string;
  name: string;
  photoUrl: string | null;
  city: string | null;
  mobile: string;
};

type ChainUser = {
  id: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  mobile: string;
  profile: { city: string | null } | null;
  treePlacement: { parentId: string | null } | null;
};

const CHAIN_INCLUDE = {
  profile: { select: { city: true } },
  treePlacement: { select: { parentId: true } },
} as const;

function toRow(user: ChainUser, level: number): LevelChartRow {
  return {
    level,
    memberId: user.memberId,
    name: user.name,
    photoUrl: user.photoUrl,
    city: user.profile?.city ?? null,
    mobile: user.mobile,
  };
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

  chain[8] = toRow(subject, 9);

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

  return chain;
}
