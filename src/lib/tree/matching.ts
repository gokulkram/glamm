import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getSettingStrings } from "@/lib/settings";
import { AUTO_MATCH_DIRECT_ENTRY_KEY } from "@/lib/settings-keys";
import { placeAsNewRoot } from "@/lib/tree/placement";
import { grantDirectRegistrationSilverPoints } from "@/lib/points/direct-registration";
import { grantGoldenRowCompletionPoint } from "@/lib/points/golden-row-completion";
import { grantNineTierJourneySilverPoints, grantNineTierJourneyBonusPoints } from "@/lib/points/nine-tier-journey";

/**
 * "Matching Member": pairing Direct Entry members who still sit at the top of
 * their own tree (List A) with members whose 3 direct slots have 2 filled and
 * 1 vacant (List B). Matching places the List A member — with any downline
 * they already have — into that vacant slot.
 */

export type ListAMember = {
  userId: string;
  memberId: string;
  name: string;
  status: string;
  photoUrl: string | null;
  joinedAt: Date;
  downline: number;
  path: string;
};

export type ListBMember = {
  userId: string;
  memberId: string;
  name: string;
  status: string;
  photoUrl: string | null;
  joinedAt: Date;
  /** How many of the 3 direct slots are filled: 2, or 1 when nobody has 2 (see getListB). */
  filled: number;
  /** The slot a match fills: the first vacant one. */
  vacantPosition: number;
  path: string;
};

/**
 * List A: paid Direct Entry members not yet placed under anyone (still a tree root). Oldest first.
 * Unpaid registrations stay out of the list until their payment is verified.
 */
export async function getListA(): Promise<ListAMember[]> {
  const rows = await prisma.$queryRaw<
    { userId: string; memberId: string; name: string; status: string; photoUrl: string | null; joinedAt: Date; downline: bigint; path: string }[]
  >`
    SELECT u.id AS "userId", u."memberId", u.name, u.status::text AS status, u."photoUrl", u."createdAt" AS "joinedAt", t.path,
           (SELECT count(*) FROM "TreePlacement" d WHERE d.path LIKE t.path || '.%') AS downline
    FROM "TreePlacement" t
    JOIN "User" u ON u.id = t."userId"
    WHERE t."parentId" IS NULL
      AND u.role = 'MEMBER'
      AND EXISTS (SELECT 1 FROM "Registration" r WHERE r."userId" = u.id AND r.method = 'DIRECT_ENTRY' AND r.status = 'ACTIVE')
    ORDER BY u."createdAt" ASC`;
  return rows.map((r) => ({ ...r, downline: Number(r.downline) }));
}

/**
 * True for a Direct Entry member who still sits at the top of their own tree,
 * i.e. is waiting for the admin (or auto match) to place them under a member.
 * Their level chart has no introducer chain yet, so it isn't shown until then.
 */
export async function isAwaitingMatching(userId: string): Promise<boolean> {
  const [placement, directEntry] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { userId }, select: { parentId: true } }),
    prisma.registration.findFirst({ where: { userId, method: "DIRECT_ENTRY" }, select: { id: true } }),
  ]);
  return !!directEntry && (!placement || placement.parentId === null);
}

/** ACTIVE members with exactly `filled` of their 3 direct slots filled. Oldest first. */
async function membersWithFilledSlots(filled: number): Promise<ListBMember[]> {
  const rows = await prisma.$queryRaw<
    { userId: string; memberId: string; name: string; status: string; photoUrl: string | null; joinedAt: Date; taken: number[]; path: string }[]
  >`
    SELECT u.id AS "userId", u."memberId", u.name, u.status::text AS status, u."photoUrl", u."createdAt" AS "joinedAt", t.path,
           array_agg(c.position) AS taken
    FROM "TreePlacement" t
    JOIN "User" u ON u.id = t."userId"
    JOIN "TreePlacement" c ON c."parentId" = t.id
    WHERE u.role = 'MEMBER' AND u.status = 'ACTIVE'
    GROUP BY u.id, t.id
    HAVING count(c.id) = ${filled}
    ORDER BY u."createdAt" ASC`;
  return rows.map(({ taken, ...r }) => ({
    ...r,
    filled,
    vacantPosition: [1, 2, 3].find((p) => !taken.includes(p)) ?? 3,
  }));
}

/**
 * List B, oldest first (first in line): ACTIVE members with 2 of their 3 direct
 * slots filled (2 completed, 1 pending). When there are none, it falls back to
 * members with 1 slot filled (1 completed, 2 pending).
 */
export async function getListB(): Promise<ListBMember[]> {
  const twoFilled = await membersWithFilledSlots(2);
  return twoFilled.length > 0 ? twoFilled : membersWithFilledSlots(1);
}

/** True when `candidatePath` is the List A member themselves or somewhere in their own downline. */
export function isInOwnTree(listAPath: string, candidatePath: string) {
  return candidatePath === listAPath || candidatePath.startsWith(listAPath + ".");
}

/**
 * Moves List A member `aUserId` (and their whole downline) into List B member
 * `bUserId`'s vacant slot, then awards the points a filled slot normally earns.
 * Returns the moved placement's id.
 */
export async function matchMember(aUserId: string, bUserId: string): Promise<string> {
  const placementId = await prisma.$transaction(async (tx) => {
    const a = await tx.treePlacement.findUnique({ where: { userId: aUserId } });
    if (!a) throw new Error("This member has no tree position.");
    if (a.parentId) throw new Error("This member is already placed under someone.");
    const paid = await tx.registration.findFirst({ where: { userId: aUserId, status: "ACTIVE" }, select: { id: true } });
    if (!paid) throw new Error("This member's registration payment hasn't been verified yet.");

    const b = await tx.treePlacement.findUnique({
      where: { userId: bUserId },
      include: { children: { select: { position: true } }, user: { select: { status: true, role: true } } },
    });
    if (!b) throw new Error("The List B member has no tree position.");
    if (b.user.role !== "MEMBER" || b.user.status !== "ACTIVE") throw new Error("The List B member is not an active member.");
    if (isInOwnTree(a.path, b.path)) throw new Error("A member cannot be placed inside their own downline.");
    // B must still be in List B: 2 slots filled, or 1 filled while no active member has 2.
    const stillInListB =
      b.children.length === 2 ||
      (b.children.length === 1 && (await countActiveMembersWithFilledSlots(tx, 2)) === 0);
    if (!stillInListB) throw new Error("That member is no longer in List B. Refresh and try again.");

    const taken = new Set(b.children.map((c) => c.position));
    const position = [1, 2, 3].find((p) => !taken.has(p))!;
    const levelShift = b.level + 1 - a.level;

    // Re-root the whole subtree under B: prefix every path with B's path and shift every level.
    await tx.$executeRaw`
      UPDATE "TreePlacement"
      SET path = ${b.path} || '.' || path, level = level + ${levelShift}
      WHERE path = ${a.path} OR path LIKE ${a.path + ".%"}`;
    await tx.treePlacement.update({ where: { id: a.id }, data: { parentId: b.id, position } });
    return a.id;
  });

  await grantSlotFilledPoints(placementId);
  return placementId;
}

async function countActiveMembersWithFilledSlots(tx: Prisma.TransactionClient, filled: number): Promise<number> {
  const [row] = await tx.$queryRaw<{ n: bigint }[]>`
    SELECT count(*) AS n FROM (
      SELECT t.id
      FROM "TreePlacement" t
      JOIN "User" u ON u.id = t."userId"
      JOIN "TreePlacement" c ON c."parentId" = t.id
      WHERE u.role = 'MEMBER' AND u.status = 'ACTIVE'
      GROUP BY t.id
      HAVING count(c.id) = ${filled}
    ) x`;
  return Number(row?.n ?? 0);
}

/** The same points a real registration earns when it fills a slot (each rule only fires if enabled). */
async function grantSlotFilledPoints(placementId: string) {
  await grantDirectRegistrationSilverPoints(placementId);
  await grantGoldenRowCompletionPoint(placementId);
  await grantNineTierJourneySilverPoints(placementId);
  await grantNineTierJourneyBonusPoints(placementId);
}

export async function isAutoMatchDirectEntry(): Promise<boolean> {
  const s = await getSettingStrings([AUTO_MATCH_DIRECT_ENTRY_KEY]);
  return s[AUTO_MATCH_DIRECT_ENTRY_KEY] === "true";
}

/**
 * Tree placement for a brand-new Direct Entry member: they become the root of
 * their own subtree. Matching (auto or by the admin) only happens once their
 * payment is verified — see autoMatchPaidDirectEntryMember.
 */
export async function placeDirectEntryMember(userId: string) {
  const existing = await prisma.treePlacement.findUnique({ where: { userId } });
  return existing ?? placeAsNewRoot(userId);
}

/**
 * Called after a Direct Entry registration is paid. With auto match on, moves
 * the member into the first List B member's vacant slot (oldest first);
 * otherwise — or when no slot is open — they wait in List A for the admin.
 * Returns true when the member was matched.
 */
export async function autoMatchPaidDirectEntryMember(userId: string): Promise<boolean> {
  if (!(await isAutoMatchDirectEntry())) return false;
  const placement = await prisma.treePlacement.findUnique({ where: { userId } });
  if (!placement || placement.parentId) return false;
  for (const b of (await getListB()).filter((m) => m.userId !== userId && !isInOwnTree(placement.path, m.path)).slice(0, 5)) {
    try {
      await matchMember(userId, b.userId);
      return true;
    } catch {
      // Slot taken in the meantime — try the next List B member.
    }
  }
  return false;
}
