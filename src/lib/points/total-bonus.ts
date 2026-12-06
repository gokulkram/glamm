import { prisma } from "@/lib/prisma";

/**
 * Total Bonus Points — the business rule:
 *   If a member holds accounts under multiple registrations (the "re-entry"
 *   method), Total Bonus Points is the sum of the Bonus Points earned in each
 *   of those accounts.
 *
 * How that maps onto the data: a Re-Registration adds a re-entry position
 * (ReEntryPlacement) to the member's User. Every Bonus Point is a ledger row on
 * that User, tagged with the account that earned it:
 *   - reEntryPlacementId = null → the member's main account
 *   - reEntryPlacementId = id   → one of their re-entry positions
 * "Bonus Points" on its own means the main account; Total Bonus Points sums
 * the main account and every re-entry position. All of those figures should
 * come from here.
 */

const APPROVED = "APPROVED" as const;

async function sumByUser(userIds: string[], mainAccountOnly: boolean): Promise<Map<string, number>> {
  const ids = [...new Set(userIds)];
  if (ids.length === 0) return new Map();
  const rows = await prisma.bonusPointLedger.groupBy({
    by: ["userId"],
    where: { userId: { in: ids }, status: APPROVED, ...(mainAccountOnly ? { reEntryPlacementId: null } : {}) },
    _sum: { points: true },
  });
  const byUser = new Map(ids.map((id) => [id, 0]));
  for (const r of rows) byUser.set(r.userId, r._sum.points ?? 0);
  return byUser;
}

/** Total Bonus Points: main account + every re-entry position, per member. */
export function getTotalBonusPointsByUser(userIds: string[]): Promise<Map<string, number>> {
  return sumByUser(userIds, false);
}

export async function getTotalBonusPoints(userId: string): Promise<number> {
  return (await getTotalBonusPointsByUser([userId])).get(userId) ?? 0;
}

/** Bonus Points earned by the main account only (no re-entry positions), per member. */
export function getMainAccountBonusPointsByUser(userIds: string[]): Promise<Map<string, number>> {
  return sumByUser(userIds, true);
}

export type BonusByAccount = {
  /** "main" for the main account, otherwise the re-entry position's id. */
  key: string;
  label: string;
  points: number;
};

/**
 * One row per account the member holds — main account first, then each paid
 * re-entry position (oldest first, even at 0 points) — whose points add up to
 * getTotalBonusPoints.
 */
export async function getBonusPointsByAccount(userId: string): Promise<BonusByAccount[]> {
  const [grouped, positions] = await Promise.all([
    prisma.bonusPointLedger.groupBy({
      by: ["reEntryPlacementId"],
      where: { userId, status: APPROVED },
      _sum: { points: true },
    }),
    prisma.reEntryPlacement.findMany({
      where: { userId, order: { status: "PAID" } },
      select: { id: true, order: { select: { orderNumber: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ]);
  const pointsOf = new Map(grouped.map((g) => [g.reEntryPlacementId, g._sum.points ?? 0]));
  const rows: BonusByAccount[] = [{ key: "main", label: "Main account", points: pointsOf.get(null) ?? 0 }];
  positions.forEach((p, i) => {
    rows.push({ key: p.id, label: `Re-entry ${i + 1} (order ${p.order.orderNumber})`, points: pointsOf.get(p.id) ?? 0 });
  });
  return rows;
}
