import { prisma } from "@/lib/prisma";

export type SponseeRow = {
  memberId: string;
  name: string;
  status: string;
  joinedAt: Date;
  placedDirectlyUnderSponsor: boolean;
};

export type SponsorTreeView = {
  user: { memberId: string; name: string; status: string };
  sponsor: { memberId: string; name: string } | null;
  sponsees: SponseeRow[];
};

/**
 * Builds the attribution tree from ReferralRelationship (who introduced
 * whom) for one member — distinct from the structural TreePlacement tree,
 * since spillover can place a referred member under a descendant of their
 * sponsor rather than directly under them.
 */
export async function getSponsorTreeView(memberId: string): Promise<SponsorTreeView | null> {
  const user = await prisma.user.findUnique({
    where: { memberId: memberId.trim().toUpperCase() },
    include: { treePlacement: { select: { id: true } } },
  });
  if (!user) return null;

  const [sponsorRel, sponseeRels] = await Promise.all([
    prisma.referralRelationship.findUnique({
      where: { refereeId: user.id },
      include: { referrer: { select: { memberId: true, name: true } } },
    }),
    prisma.referralRelationship.findMany({
      where: { referrerId: user.id },
      include: {
        referee: {
          select: {
            memberId: true,
            name: true,
            status: true,
            treePlacement: { select: { parentId: true } },
          },
        },
      },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  return {
    user: { memberId: user.memberId, name: user.name, status: user.status },
    sponsor: sponsorRel ? { memberId: sponsorRel.referrer.memberId, name: sponsorRel.referrer.name } : null,
    sponsees: sponseeRels.map((r) => ({
      memberId: r.referee.memberId,
      name: r.referee.name,
      status: r.referee.status,
      joinedAt: r.createdAt,
      placedDirectlyUnderSponsor: r.referee.treePlacement?.parentId === user.treePlacement?.id,
    })),
  };
}
