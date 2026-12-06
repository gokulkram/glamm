/**
 * Awards the Silver / Golden / Bonus points that real referral registrations
 * earn, for the dummy members created by fill-levels-under-member.ts (or
 * seed-under-member.ts) under a member — replayed in placement order, exactly
 * as registerReferralEntry would have triggered them:
 *   - SILVER_DIRECT_REGISTRATION (+ completion bonus when a parent's 3rd slot fills)
 *   - GOLDEN_ROW_COMPLETION      (row-9 set completion)
 *   - SILVER_NINE_TIER_JOURNEY   (ancestors within their 50-day journey)
 *   - BONUS_NINE_TIER_JOURNEY    (same, as Bonus Points)
 * Each rule still only fires if an admin has it enabled. Safe to re-run:
 * placements that already have point entries are skipped.
 *
 * Usage: npx tsx prisma/grant-points-for-dummies.ts <memberId>
 */
import { prisma } from "@/lib/prisma";
import { SILVER_DIRECT_REGISTRATION_RULE_CODE } from "@/lib/points/direct-registration";
import { GOLDEN_ROW_COMPLETION_RULE_CODE } from "@/lib/points/golden-row-completion";
import { grantNineTierJourneySilverPoints, grantNineTierJourneyBonusPoints } from "@/lib/points/nine-tier-journey";

async function main() {
  const tag = (process.argv[2] ?? "").trim().toUpperCase();
  if (!tag) throw new Error("Usage: npx tsx prisma/grant-points-for-dummies.ts <memberId>");

  const placements = await prisma.treePlacement.findMany({
    where: { user: { email: { contains: `sub.${tag.toLowerCase()}.` } } },
    select: { id: true, parentId: true, path: true },
    orderBy: [{ createdAt: "asc" }, { level: "asc" }, { path: "asc" }],
  });
  if (placements.length === 0) throw new Error(`No dummy members found under ${tag}.`);
  const ids = placements.map((p) => p.id);

  const alreadyDone = new Set(
    [
      ...(await prisma.silverPointLedger.findMany({ where: { sourceId: { in: ids } }, select: { sourceId: true } })),
      ...(await prisma.bonusPointLedger.findMany({ where: { sourceId: { in: ids } }, select: { sourceId: true } })),
      ...(await prisma.goldenPointLedger.findMany({ where: { sourceId: { in: ids } }, select: { sourceId: true } })),
    ].map((r) => r.sourceId),
  );

  const [directRule, goldenRule] = await Promise.all([
    prisma.rewardRule.findUnique({ where: { code: SILVER_DIRECT_REGISTRATION_RULE_CODE } }),
    prisma.rewardRule.findUnique({ where: { code: GOLDEN_ROW_COMPLETION_RULE_CODE } }),
  ]);
  const direct = directRule?.isEnabled
    ? ({ pointsPerDirectRegistration: 1, completionBonusPoints: 3, completionStars: 1, ...(directRule.config as object) } as {
        pointsPerDirectRegistration: number;
        completionBonusPoints: number;
        completionStars: number;
      })
    : null;
  const golden = goldenRule?.isEnabled
    ? { row: 9, positionsPerPoint: 3, nominalAmountInr: 100, ...(goldenRule.config as object) } as { row: number; positionsPerPoint: number; nominalAmountInr: number }
    : null;

  let done = 0;
  let skipped = 0;
  for (const p of placements) {
    if (alreadyDone.has(p.id)) {
      skipped++;
      continue;
    }
    if (!p.parentId) continue;

    const parent = await prisma.treePlacement.findUnique({
      where: { id: p.parentId },
      select: { userId: true, children: { select: { id: true }, orderBy: [{ createdAt: "asc" }, { position: "asc" }] } },
    });
    if (!parent) continue;
    // Was this placement the one that filled the parent's 3rd slot?
    const completedSet = parent.children.length === 3 && parent.children[2]!.id === p.id;

    if (direct) {
      await prisma.silverPointLedger.create({
        data: {
          userId: parent.userId,
          points: direct.pointsPerDirectRegistration,
          reason: "New registration filled a direct slot under your account.",
          sourceType: "DIRECT_REGISTRATION",
          sourceId: p.id,
          status: "APPROVED",
        },
      });
      if (completedSet) {
        await prisma.silverPointLedger.create({
          data: {
            userId: parent.userId,
            points: direct.completionBonusPoints,
            reason: `All 3 direct slots filled — ${direct.completionStars} star position awarded.`,
            sourceType: "DIRECT_SLOTS_COMPLETE",
            sourceId: p.id,
            status: "APPROVED",
          },
        });
      }
    }

    if (golden && completedSet && parent.children.length === golden.positionsPerPoint) {
      const segs = p.path.split(".");
      const idx = segs.length - 1 - golden.row;
      const ancestor = idx >= 0 ? await prisma.treePlacement.findUnique({ where: { id: segs[idx]! }, select: { userId: true } }) : null;
      if (ancestor) {
        await prisma.goldenPointLedger.create({
          data: {
            userId: ancestor.userId,
            points: 1,
            amountInr: golden.nominalAmountInr,
            level: golden.row,
            reason: `A set of ${golden.positionsPerPoint} registrations completed in row ${golden.row} below your entry.`,
            sourceType: "ROW_SET_COMPLETE",
            sourceId: p.id,
            status: "APPROVED",
          },
        });
      }
    }

    await grantNineTierJourneySilverPoints(p.id);
    await grantNineTierJourneyBonusPoints(p.id);
    done++;
    if (done % 50 === 0) console.log(`  ${done} placements processed...`);
  }

  console.log(`\nDone. Points granted for ${done} dummy placements under ${tag} (${skipped} already had points, skipped).`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
