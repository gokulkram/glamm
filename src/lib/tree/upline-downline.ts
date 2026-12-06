import { prisma } from "@/lib/prisma";

export type UplineRow = { memberId: string; name: string; level: number };
export type DownlineRow = { memberId: string; name: string; status: string; level: number; position: number; childCount: number };

export type UplineDownlineView = {
  user: { memberId: string; name: string; status: string; level: number };
  upline: UplineRow[]; // closest sponsor first, root last
  directDownline: DownlineRow[];
  totalDownlineCount: number;
};

export async function getUplineDownlineView(memberId: string): Promise<UplineDownlineView | null> {
  const user = await prisma.user.findUnique({
    where: { memberId: memberId.trim().toUpperCase() },
    include: { treePlacement: true },
  });
  if (!user || !user.treePlacement) return null;

  const upline: UplineRow[] = [];
  let parentId = user.treePlacement.parentId;
  while (parentId) {
    const parent = await prisma.treePlacement.findUnique({
      where: { id: parentId },
      include: { user: { select: { memberId: true, name: true } } },
    });
    if (!parent) break;
    upline.push({ memberId: parent.user.memberId, name: parent.user.name, level: parent.level });
    parentId = parent.parentId;
  }

  const [children, totalDownlineCount] = await Promise.all([
    prisma.treePlacement.findMany({
      where: { parentId: user.treePlacement.id },
      include: { user: { select: { memberId: true, name: true, status: true } }, _count: { select: { children: true } } },
      orderBy: { position: "asc" },
    }),
    prisma.treePlacement.count({ where: { path: { startsWith: `${user.treePlacement.path}.` } } }),
  ]);

  return {
    user: { memberId: user.memberId, name: user.name, status: user.status, level: user.treePlacement.level },
    upline,
    directDownline: children.map((c) => ({
      memberId: c.user.memberId,
      name: c.user.name,
      status: c.user.status,
      level: c.level,
      position: c.position,
      childCount: c._count.children,
    })),
    totalDownlineCount,
  };
}
