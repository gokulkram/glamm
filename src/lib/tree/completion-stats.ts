import { prisma } from "@/lib/prisma";

export type LegCompletionCounts = {
  /** All 3 direct slots filled. */
  completed: number;
  /** 1 or 2 direct slots filled. */
  underProcess: number;
  /** No direct slots filled yet. */
  newMember: number;
};

/** Classifies every placed member by how many of their 3 direct slots are filled. */
export async function getLegCompletionCounts(): Promise<LegCompletionCounts> {
  const [placements, childCounts] = await Promise.all([
    prisma.treePlacement.findMany({ select: { id: true } }),
    prisma.treePlacement.groupBy({
      by: ["parentId"],
      where: { parentId: { not: null } },
      _count: { _all: true },
    }),
  ]);

  const childCountByParentId = new Map(childCounts.map((c) => [c.parentId as string, c._count._all]));

  const counts: LegCompletionCounts = { completed: 0, underProcess: 0, newMember: 0 };
  for (const placement of placements) {
    const filled = childCountByParentId.get(placement.id) ?? 0;
    if (filled >= 3) counts.completed++;
    else if (filled >= 1) counts.underProcess++;
    else counts.newMember++;
  }
  return counts;
}
