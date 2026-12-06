import { prisma } from "@/lib/prisma";
import { isWithinSubtree } from "@/lib/tree/view";
import { MAX_CHILDREN_PER_NODE } from "@/lib/reentry/placement";

export type ReEntryCandidate = {
  userId: string;
  memberId: string;
  name: string;
  photoUrl: string | null;
  reEntryPlacementId: string;
};

/**
 * Every member in the viewer's own downline (at any depth, via the main
 * TreePlacement tree — same permission boundary as "View Tree") who already
 * holds at least one re-entry placement with an open leg. Picking one of
 * these places the viewer's new re-entry under that placement.
 */
export async function getReEntryCandidatesInDownline(viewerUserId: string): Promise<ReEntryCandidate[]> {
  const placement = await prisma.treePlacement.findUnique({ where: { userId: viewerUserId } });
  if (!placement) return [];

  const descendants = await prisma.treePlacement.findMany({
    where: { path: { startsWith: `${placement.path}.` } },
    include: { user: { select: { id: true, memberId: true, name: true, photoUrl: true } } },
  });
  if (descendants.length === 0) return [];

  const placements = await prisma.reEntryPlacement.findMany({
    where: { userId: { in: descendants.map((d) => d.userId) } },
    include: { children: { select: { id: true } } },
    orderBy: { createdAt: "asc" },
  });

  const openPlacementByUserId = new Map<string, string>();
  for (const p of placements) {
    if (p.children.length < MAX_CHILDREN_PER_NODE && !openPlacementByUserId.has(p.userId)) {
      openPlacementByUserId.set(p.userId, p.id);
    }
  }

  const candidates: ReEntryCandidate[] = [];
  for (const d of descendants) {
    const reEntryPlacementId = openPlacementByUserId.get(d.userId);
    if (!reEntryPlacementId) continue;
    candidates.push({
      userId: d.user.id,
      memberId: d.user.memberId,
      name: d.user.name,
      photoUrl: d.user.photoUrl,
      reEntryPlacementId,
    });
  }
  return candidates;
}

export type ResolveReEntryTargetResult = { ok: true; placementId: string } | { ok: false; error: string };

/** Resolves a manually-entered Member ID to an open re-entry slot, scoped to the viewer's own downline. */
export async function resolveReEntryTargetByMemberId(
  viewerUserId: string,
  memberId: string,
): Promise<ResolveReEntryTargetResult> {
  const viewerPlacement = await prisma.treePlacement.findUnique({ where: { userId: viewerUserId } });
  if (!viewerPlacement) return { ok: false, error: "You don't have a tree placement yet." };

  const target = await prisma.user.findUnique({
    where: { memberId: memberId.trim().toUpperCase() },
    include: { treePlacement: true },
  });
  if (!target || !target.treePlacement) {
    return { ok: false, error: "No member found with that ID." };
  }

  const allowed = await isWithinSubtree(viewerPlacement.id, target.treePlacement.id);
  if (!allowed) {
    return { ok: false, error: "You can only re-enter under your own downline." };
  }

  const targetPlacements = await prisma.reEntryPlacement.findMany({
    where: { userId: target.id },
    include: { children: { select: { id: true } } },
    orderBy: { createdAt: "asc" },
  });
  const withOpenSlot = targetPlacements.find((p) => p.children.length < MAX_CHILDREN_PER_NODE);

  if (!withOpenSlot) {
    return { ok: false, error: "That member doesn't have an open re-entry slot." };
  }

  return { ok: true, placementId: withOpenSlot.id };
}

/**
 * Re-validates a client-supplied placement id server-side before using it —
 * never trust it on its own. Confirms it belongs to someone in the viewer's
 * own downline and still has an open slot (it may have filled, or someone
 * else may have claimed it, since the candidate list was fetched).
 */
export async function isValidReEntryTargetForViewer(viewerUserId: string, placementId: string): Promise<boolean> {
  const [viewerPlacement, target] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { userId: viewerUserId } }),
    prisma.reEntryPlacement.findUnique({ where: { id: placementId }, include: { children: { select: { id: true } } } }),
  ]);
  if (!viewerPlacement || !target) return false;
  if (target.children.length >= MAX_CHILDREN_PER_NODE) return false;

  const targetUserPlacement = await prisma.treePlacement.findUnique({ where: { userId: target.userId } });
  if (!targetUserPlacement) return false;

  return isWithinSubtree(viewerPlacement.id, targetUserPlacement.id);
}
