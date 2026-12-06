import { prisma } from "@/lib/prisma";
import { buildAchievements } from "@/lib/achievements";

export async function getTotalJoiningStats() {
  const [members, customers, totalRegistrations] = await Promise.all([
    prisma.user.count({ where: { role: "MEMBER" } }),
    prisma.user.count({ where: { role: "CUSTOMER" } }),
    prisma.registration.count(),
  ]);
  return { members, customers, totalRegistrations };
}

export async function getTotalCollection() {
  const result = await prisma.order.aggregate({
    where: { status: "PAID" },
    _sum: { amount: true },
    _count: { _all: true },
  });
  return {
    totalInr: Number(result._sum.amount ?? 0),
    paidOrderCount: result._count._all,
  };
}

export async function getMemberStatusBreakdown() {
  const rows = await prisma.user.groupBy({
    by: ["status"],
    where: { role: { in: ["MEMBER", "CUSTOMER"] } },
    _count: { _all: true },
  });
  const byStatus: Record<string, number> = { ACTIVE: 0, PENDING: 0, SUSPENDED: 0, INACTIVE: 0 };
  for (const row of rows) byStatus[row.status] = row._count._all;
  return byStatus;
}

export type AchieverRow = {
  userId: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  level: number;
  directReferralCount: number;
  totalPoints: number;
  unlockedCount: number;
  unlockedLabels: string[];
};

/** Members who've unlocked at least one real achievement, ranked by how many. */
export async function getAchieversList(limit = 20): Promise<AchieverRow[]> {
  const placements = await prisma.treePlacement.findMany({
    include: {
      user: { select: { id: true, memberId: true, name: true, photoUrl: true } },
      _count: { select: { children: true } },
    },
  });
  if (placements.length === 0) return [];

  const userIds = placements.map((p) => p.userId);
  const [silverSums, goldenSums] = await Promise.all([
    prisma.silverPointLedger.groupBy({
      by: ["userId"],
      where: { status: "APPROVED", userId: { in: userIds } },
      _sum: { points: true },
    }),
    prisma.goldenPointLedger.groupBy({
      by: ["userId"],
      where: { status: "APPROVED", userId: { in: userIds } },
      _sum: { points: true },
    }),
  ]);
  const pointsByUser = new Map<string, number>();
  for (const row of silverSums) pointsByUser.set(row.userId, (pointsByUser.get(row.userId) ?? 0) + (row._sum.points ?? 0));
  for (const row of goldenSums) pointsByUser.set(row.userId, (pointsByUser.get(row.userId) ?? 0) + (row._sum.points ?? 0));

  const rows: AchieverRow[] = placements.map((p) => {
    const achievements = buildAchievements({
      directReferralCount: p._count.children,
      level: p.level,
      totalPoints: pointsByUser.get(p.userId) ?? 0,
    });
    const unlocked = achievements.filter((a) => a.unlocked);
    return {
      userId: p.user.id,
      memberId: p.user.memberId,
      name: p.user.name,
      photoUrl: p.user.photoUrl,
      level: p.level,
      directReferralCount: p._count.children,
      totalPoints: pointsByUser.get(p.userId) ?? 0,
      unlockedCount: unlocked.length,
      unlockedLabels: unlocked.map((a) => a.label),
    };
  });

  return rows
    .filter((r) => r.unlockedCount > 1) // more than just the trivial "Getting Started" badge
    .sort((a, b) => b.unlockedCount - a.unlockedCount || b.level - a.level || b.directReferralCount - a.directReferralCount)
    .slice(0, limit);
}
