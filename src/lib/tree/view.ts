import { prisma } from "@/lib/prisma";
import { maskName } from "@/lib/registration/mask";
import { MAX_CHILDREN_PER_NODE, MAX_VIEWABLE_LEVELS } from "@/lib/tree/placement";

const DEFAULT_AVATAR = "/avatars/default-avatar.svg";

export type TreeNodeView = {
  placementId: string;
  userId: string;
  memberId: string;
  displayName: string;
  photoUrl: string;
  status: string;
  level: number;
  position: number;
  childCount: number;
  canExpand: boolean;
};

async function toNodeView(
  placement: { id: string; userId: string; level: number; position: number; children: { id: string }[] },
  viewerUserId: string | undefined,
  rootLevel: number,
): Promise<TreeNodeView> {
  const user = await prisma.user.findUniqueOrThrow({
    where: { id: placement.userId },
    select: {
      memberId: true,
      name: true,
      status: true,
      photoUrl: true,
      profile: { select: { showPhotoToOthers: true } },
    },
  });
  const relativeLevel = placement.level - rootLevel;
  const isSelf = placement.userId === viewerUserId;
  // Real photos are shown for the viewer's own node, or for anyone else who
  // has opted in via "Show my photo to other members" at registration —
  // same privacy rule as masked names otherwise, applied to a more
  // sensitive field.
  const canSeePhoto = isSelf || user.profile?.showPhotoToOthers === true;
  return {
    placementId: placement.id,
    userId: placement.userId,
    memberId: user.memberId,
    displayName: isSelf ? user.name : maskName(user.name),
    photoUrl: canSeePhoto ? (user.photoUrl ?? DEFAULT_AVATAR) : DEFAULT_AVATAR,
    status: user.status,
    level: relativeLevel,
    position: placement.position,
    childCount: placement.children.length,
    canExpand: placement.children.length > 0 && relativeLevel < MAX_VIEWABLE_LEVELS,
  };
}

/** Loads a node plus its direct children only — never the whole subtree. */
export async function getNodeWithChildren(placementId: string, viewerUserId?: string) {
  const node = await prisma.treePlacement.findUnique({
    where: { id: placementId },
    include: { children: { select: { id: true }, orderBy: { position: "asc" } } },
  });
  if (!node) return null;

  // The relative level is reported against the subtree's own root, found by
  // walking the dot-separated path back to its first segment.
  const rootId = node.path.split(".")[0]!;
  const root = rootId === node.id ? node : await prisma.treePlacement.findUnique({ where: { id: rootId } });
  const rootLevel = root?.level ?? node.level;

  const children = await prisma.treePlacement.findMany({
    where: { parentId: node.id },
    include: { children: { select: { id: true } } },
    orderBy: { position: "asc" },
  });

  return {
    node: await toNodeView(node, viewerUserId, rootLevel),
    children: await Promise.all(children.map((c) => toNodeView(c, viewerUserId, rootLevel))),
  };
}

/** True if `targetPlacementId` is the viewer's own node or a descendant of it. */
export async function isWithinSubtree(viewerPlacementId: string, targetPlacementId: string) {
  if (viewerPlacementId === targetPlacementId) return true;
  const [viewer, target] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { id: viewerPlacementId }, select: { path: true } }),
    prisma.treePlacement.findUnique({ where: { id: targetPlacementId }, select: { path: true } }),
  ]);
  if (!viewer || !target) return false;
  return target.path.startsWith(`${viewer.path}.`);
}

export type MyTeamRow = {
  placementId: string;
  memberId: string;
  displayName: string;
  status: string;
  level: number; // relative to the viewer, 1 = direct
  directReferrals: number;
  joinedAt: Date;
};

/** Every descendant in a member's own downline, flat (not tree-shaped) — their own roster list. */
export async function getMyTeamList(userId: string): Promise<MyTeamRow[] | null> {
  const viewerPlacement = await prisma.treePlacement.findUnique({ where: { userId } });
  if (!viewerPlacement) return null;

  const descendants = await prisma.treePlacement.findMany({
    where: { path: { startsWith: `${viewerPlacement.path}.` } },
    include: {
      user: { select: { memberId: true, name: true, status: true } },
      _count: { select: { children: true } },
    },
    orderBy: { createdAt: "asc" },
  });

  return descendants.map((d) => ({
    placementId: d.id,
    memberId: d.user.memberId,
    displayName: maskName(d.user.name),
    status: d.user.status,
    level: d.level - viewerPlacement.level,
    directReferrals: d._count.children,
    joinedAt: d.createdAt,
  }));
}

export type NetworkSearchMatch = { memberId: string; displayName: string; status: string };

/**
 * Member-facing search across their own downline only — matches Member ID,
 * name, or mobile number, but mobile is a search key only and is never
 * returned (not shown to downline members elsewhere either). Names are
 * masked under the same privacy rule as the rest of the tree view.
 */
export async function searchMyNetwork(viewerUserId: string, query: string): Promise<NetworkSearchMatch[]> {
  const q = query.trim();
  if (!q) return [];

  const viewerPlacement = await prisma.treePlacement.findUnique({
    where: { userId: viewerUserId },
    select: { path: true },
  });
  if (!viewerPlacement) return [];

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { memberId: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { mobile: { contains: q } },
      ],
      treePlacement: {
        OR: [{ path: viewerPlacement.path }, { path: { startsWith: `${viewerPlacement.path}.` } }],
      },
    },
    orderBy: { name: "asc" },
    take: 20,
  });

  return users.map((u) => ({
    memberId: u.memberId,
    displayName: u.id === viewerUserId ? u.name : maskName(u.name),
    status: u.status,
  }));
}

export async function findPlacementByMemberId(memberId: string) {
  const user = await prisma.user.findUnique({
    where: { memberId: memberId.trim().toUpperCase() },
    include: { treePlacement: true },
  });
  return user?.treePlacement ?? null;
}

export type LevelCapacityRow = { level: number; available: number; filled: number };

/**
 * Per-level capacity report for a member's own subtree: level 1 is the
 * member themself, level 2 is their 3 direct slots, level 3 is 9, etc.
 * (3^(level-1) available slots per level, up to MAX_VIEWABLE_LEVELS).
 * "Filled" counts real placements that currently occupy those slots.
 */
export async function getLevelCapacityReport(userId: string): Promise<LevelCapacityRow[] | null> {
  const viewerPlacement = await prisma.treePlacement.findUnique({ where: { userId } });
  if (!viewerPlacement) return null;

  const descendants = await prisma.treePlacement.findMany({
    where: { path: { startsWith: `${viewerPlacement.path}.` } },
    select: { level: true },
  });

  const filledByRelativeLevel = new Map<number, number>();
  for (const d of descendants) {
    const relativeLevel = d.level - viewerPlacement.level;
    filledByRelativeLevel.set(relativeLevel, (filledByRelativeLevel.get(relativeLevel) ?? 0) + 1);
  }

  const rows: LevelCapacityRow[] = [{ level: 1, available: 1, filled: 1 }];
  for (let level = 2; level <= MAX_VIEWABLE_LEVELS; level++) {
    const relativeLevel = level - 1;
    rows.push({
      level,
      available: MAX_CHILDREN_PER_NODE ** relativeLevel,
      filled: filledByRelativeLevel.get(relativeLevel) ?? 0,
    });
  }
  return rows;
}

export type LevelCompletionSummary = {
  currentLevel: number;
  deepestFilledLevel: number;
  totalFilled: number;
  totalAvailable: number;
  percentComplete: number;
};

/** Rolls the per-level capacity report up into a single completion summary for a member's own subtree. */
export async function getLevelCompletionSummary(userId: string): Promise<LevelCompletionSummary | null> {
  const [viewerPlacement, rows] = await Promise.all([
    prisma.treePlacement.findUnique({ where: { userId }, select: { level: true } }),
    getLevelCapacityReport(userId),
  ]);
  if (!viewerPlacement || !rows) return null;

  const downlineRows = rows.filter((r) => r.level > 1);
  const totalFilled = downlineRows.reduce((sum, r) => sum + r.filled, 0);
  const totalAvailable = downlineRows.reduce((sum, r) => sum + r.available, 0);
  const deepestFilledLevel = rows.reduce((deepest, r) => (r.filled > 0 ? r.level : deepest), 1);

  return {
    currentLevel: viewerPlacement.level,
    deepestFilledLevel,
    totalFilled,
    totalAvailable,
    percentComplete: totalAvailable > 0 ? Math.round((totalFilled / totalAvailable) * 100) : 0,
  };
}
