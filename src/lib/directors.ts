import { prisma } from "@/lib/prisma";

export const DIRECTOR_THRESHOLD_POINTS = 600_000;

export async function getMyBonusPointsTotal(userId: string): Promise<number> {
  const entries = await prisma.bonusPointLedger.findMany({ where: { userId, status: "APPROVED" } });
  return entries.reduce((sum, e) => sum + e.points, 0);
}

export type DirectorListEntry = {
  userId: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  totalBonusPoints: number;
};

/** Everyone whose approved Bonus Points total has reached the Director threshold, ranked highest first. */
export async function getDirectorLevelList(): Promise<DirectorListEntry[]> {
  const grouped = await prisma.bonusPointLedger.groupBy({
    by: ["userId"],
    where: { status: "APPROVED" },
    _sum: { points: true },
  });

  const qualifying = grouped
    .map((r) => ({ userId: r.userId, totalBonusPoints: r._sum.points ?? 0 }))
    .filter((r) => r.totalBonusPoints >= DIRECTOR_THRESHOLD_POINTS)
    .sort((a, b) => b.totalBonusPoints - a.totalBonusPoints);

  if (qualifying.length === 0) return [];

  const users = await prisma.user.findMany({
    where: { id: { in: qualifying.map((q) => q.userId) } },
    select: { id: true, memberId: true, name: true, photoUrl: true },
  });
  const userById = new Map(users.map((u) => [u.id, u]));

  return qualifying.map((q) => {
    const u = userById.get(q.userId);
    return {
      userId: q.userId,
      memberId: u?.memberId ?? "",
      name: u?.name ?? "",
      photoUrl: u?.photoUrl ?? null,
      totalBonusPoints: q.totalBonusPoints,
    };
  });
}
