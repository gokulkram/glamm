import { prisma } from "@/lib/prisma";

export type MemberPointsSummaryRow = {
  userId: string;
  memberId: string;
  name: string;
  silverPoints: number;
  goldenPoints: number;
  bonusPoints: number;
  total: number;
};

/** Approved Silver/Golden/Bonus Point totals per member, highest total first. */
export async function getMemberPointsSummaryList(): Promise<MemberPointsSummaryRow[]> {
  const [silver, golden, bonus, users] = await Promise.all([
    prisma.silverPointLedger.groupBy({ by: ["userId"], where: { status: "APPROVED" }, _sum: { points: true } }),
    prisma.goldenPointLedger.groupBy({ by: ["userId"], where: { status: "APPROVED" }, _sum: { points: true } }),
    prisma.bonusPointLedger.groupBy({ by: ["userId"], where: { status: "APPROVED" }, _sum: { points: true } }),
    prisma.user.findMany({ where: { role: "MEMBER" }, select: { id: true, memberId: true, name: true } }),
  ]);

  const silverByUser = new Map(silver.map((r) => [r.userId, r._sum.points ?? 0]));
  const goldenByUser = new Map(golden.map((r) => [r.userId, r._sum.points ?? 0]));
  const bonusByUser = new Map(bonus.map((r) => [r.userId, r._sum.points ?? 0]));

  const rows = users
    .map((u) => {
      const silverPoints = silverByUser.get(u.id) ?? 0;
      const goldenPoints = goldenByUser.get(u.id) ?? 0;
      const bonusPoints = bonusByUser.get(u.id) ?? 0;
      return {
        userId: u.id,
        memberId: u.memberId,
        name: u.name,
        silverPoints,
        goldenPoints,
        bonusPoints,
        total: silverPoints + goldenPoints + bonusPoints,
      };
    })
    .filter((r) => r.total > 0)
    .sort((a, b) => b.total - a.total);

  return rows;
}
