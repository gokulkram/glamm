import { prisma } from "@/lib/prisma";

export type NetworkSearchRow = {
  userId: string;
  memberId: string;
  name: string;
  mobile: string;
  status: string;
  level: number | null;
};

/** Searches across Member ID, name, and mobile — not just the exact Member ID match the tree explorer uses. */
export async function searchNetwork(query: string): Promise<NetworkSearchRow[]> {
  const q = query.trim();
  if (!q) return [];

  const users = await prisma.user.findMany({
    where: {
      OR: [
        { memberId: { contains: q, mode: "insensitive" } },
        { name: { contains: q, mode: "insensitive" } },
        { mobile: { contains: q } },
      ],
    },
    include: { treePlacement: { select: { level: true } } },
    orderBy: { name: "asc" },
    take: 50,
  });

  return users.map((u) => ({
    userId: u.id,
    memberId: u.memberId,
    name: u.name,
    mobile: u.mobile,
    status: u.status,
    level: u.treePlacement?.level ?? null,
  }));
}
