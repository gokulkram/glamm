import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const MAX_CHILDREN_PER_NODE = 3;
export const MAX_VIEWABLE_LEVELS = 10;

/**
 * Finds the first available placement slot by breadth-first search starting
 * at `rootPlacementId`. This is the "spillover" search a forced-matrix
 * structure needs once a sponsor's own 3 slots are full — the new member is
 * placed in the sponsor's own subtree, never under an arbitrary node, and
 * never under a node outside the sponsor's descendants. One BFS level is
 * fetched at a time, never the whole subtree at once.
 */
async function findOpenSlot(rootPlacementId: string) {
  let queue: string[] = [rootPlacementId];

  while (queue.length > 0) {
    const nodes = await prisma.treePlacement.findMany({
      where: { id: { in: queue } },
      include: { children: { select: { position: true } } },
    });

    for (const node of nodes) {
      if (node.children.length < MAX_CHILDREN_PER_NODE) {
        const taken = new Set(node.children.map((c) => c.position));
        let position = 1;
        while (taken.has(position)) position++;
        return { parentId: node.id, parentPath: node.path, parentLevel: node.level, position };
      }
    }

    const children = await prisma.treePlacement.findMany({
      where: { parentId: { in: queue } },
      select: { id: true },
    });
    queue = children.map((c) => c.id);
  }

  throw new Error("No open placement slot found under this sponsor.");
}

/** A Direct Entry (or sponsorless Referral) member becomes the root of their own subtree. */
export async function placeAsNewRoot(userId: string) {
  const id = randomUUID();
  return prisma.treePlacement.create({
    data: { id, userId, parentId: null, level: 0, position: 1, path: id },
  });
}

/**
 * Places a newly referred member under their sponsor's subtree, using
 * spillover if the sponsor's own 3 direct slots are full. Safe under
 * concurrent placements: a unique (parentId, position) constraint catches
 * races, and the search is retried from scratch on conflict.
 */
export async function placeUnderSponsor(userId: string, sponsorUserId: string) {
  const maxAttempts = 5;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const sponsorPlacement = await prisma.treePlacement.findUnique({
      where: { userId: sponsorUserId },
    });
    if (!sponsorPlacement) {
      throw new Error("Sponsor has no tree placement; cannot place referred member.");
    }

    const slot = await findOpenSlot(sponsorPlacement.id);
    const id = randomUUID();
    const path = `${slot.parentPath}.${id}`;

    try {
      return await prisma.treePlacement.create({
        data: {
          id,
          userId,
          parentId: slot.parentId,
          level: slot.parentLevel + 1,
          position: slot.position,
          path,
        },
      });
    } catch (error) {
      const isSlotRace =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2002" &&
        (error.meta?.target as string[] | undefined)?.includes("position");
      if (isSlotRace && attempt < maxAttempts - 1) continue;
      throw error;
    }
  }

  throw new Error("Could not place member in tree after multiple attempts.");
}
