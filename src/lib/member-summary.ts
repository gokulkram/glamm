import { prisma } from "@/lib/prisma";
import { buildAchievements, type Achievement } from "@/lib/achievements";
import { getLevelCompletionSummary } from "@/lib/tree/view";
import { getDirectCompletionStars, formatStarLabel } from "@/lib/points/direct-registration";
import type { MemberSummaryStats } from "@/components/dashboard/member-summary-card";

/**
 * Builds the "You" / "Your Referrer" card data shown on the member home
 * page and other in-shell pages — points balances, star position, and
 * level-completion status for a given user. Shared across pages so they
 * stay consistent rather than re-deriving this per page.
 */
export async function getMemberSummary(
  userId: string,
  viewerIsSelf: boolean,
): Promise<{ stats: MemberSummaryStats; achievements: Achievement[] }> {
  const [u, silverEntries, silverPendingEntries, goldenEntries, bonusEntries, placement, directReferralCount, directStars] =
    await Promise.all([
      prisma.user.findUniqueOrThrow({
        where: { id: userId },
        select: { name: true, memberId: true, photoUrl: true, profile: { select: { showPhotoToOthers: true } } },
      }),
      prisma.silverPointLedger.findMany({ where: { userId, status: "APPROVED" } }),
      prisma.silverPointLedger.findMany({ where: { userId, status: "PENDING" } }),
      prisma.goldenPointLedger.findMany({ where: { userId, status: "APPROVED" } }),
      prisma.bonusPointLedger.findMany({ where: { userId, status: "APPROVED" } }),
      prisma.treePlacement.findUnique({ where: { userId } }),
      prisma.referralRelationship.count({ where: { referrerId: userId } }),
      getDirectCompletionStars(userId),
    ]);

  const silverPoints = silverEntries.reduce((sum, e) => sum + e.points, 0);
  const silverPendingPoints = silverPendingEntries.reduce((sum, e) => sum + e.points, 0);
  const goldenPoints = goldenEntries.reduce((sum, e) => sum + e.points, 0);
  const bonusPoints = bonusEntries.reduce((sum, e) => sum + e.points, 0);
  const achievements = buildAchievements({
    directReferralCount,
    level: placement?.level ?? null,
    totalPoints: silverPoints + goldenPoints + bonusPoints,
  });
  const levelSummary = placement ? await getLevelCompletionSummary(userId) : null;
  const canSeePhoto = viewerIsSelf || u.profile?.showPhotoToOthers === true;

  return {
    stats: {
      name: u.name,
      memberId: u.memberId,
      photoUrl: canSeePhoto ? u.photoUrl : null,
      silverPoints,
      silverPendingPoints,
      bonusPoints,
      goldenPoints,
      starLabel: formatStarLabel(directStars),
      levelLabel: levelSummary
        ? `Level ${levelSummary.currentLevel} of 10 · ${levelSummary.percentComplete}% filled`
        : "No tree placement",
    },
    achievements,
  };
}
