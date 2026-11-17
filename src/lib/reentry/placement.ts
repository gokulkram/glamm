import { randomUUID } from "crypto";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

export const MAX_CHILDREN_PER_NODE = 3;

/**
 * Breadth-first search for the first open slot under `rootPlacementId`, within
 * the re-entry tree only — mirrors src/lib/tree/placement.ts's findOpenSlot
 * exactly, just against the independent ReEntryPlacement model.
 */
async function findOpenSlot(rootPlacementId: string) {
  let queue: string[] = [rootPlacementId];

  while (queue.length > 0) {
    const nodes = await prisma.reEntryPlacement.findMany({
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

    const children = await prisma.reEntryPlacement.findMany({
      where: { parentId: { in: queue } },
      select: { id: true },
    });
    queue = children.map((c) => c.id);
  }

  throw new Error("No open re-entry slot found under that placement.");
}

/** A re-registration with no chosen target becomes a fresh, standalone re-entry position. */
export async function placeReEntryAsNewRoot(userId: string, orderId: string) {
  const id = randomUUID();
  return prisma.reEntryPlacement.create({
    data: { id, userId, orderId, parentId: null, level: 0, position: 1, path: id },
  });
}

/**
 * Places a new re-entry position under an existing re-entry placement, using
 * the same spillover-and-retry-on-conflict approach as the main tree's
 * placeUnderSponsor.
 */
export async function placeReEntryUnderPlacement(userId: string, orderId: string, targetPlacementId: string) {
  const maxAttempts = 5;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const target = await prisma.reEntryPlacement.findUnique({ where: { id: targetPlacementId } });
    if (!target) {
      throw new Error("That re-entry placement no longer exists.");
    }

    const slot = await findOpenSlot(target.id);
    const id = randomUUID();
    const path = `${slot.parentPath}.${id}`;

    try {
      return await prisma.reEntryPlacement.create({
        data: {
          id,
          userId,
          orderId,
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

  throw new Error("Could not place the re-entry after multiple attempts.");
}
