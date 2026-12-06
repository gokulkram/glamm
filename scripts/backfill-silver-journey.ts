/**
 * One-off catch-up after switching on "Silver Point per post, 50-day journey,
 * 9-tier structure" (SILVER_NINE_TIER_JOURNEY). Credits the Silver Points members
 * would have earned for past registrations while the rule was off — same rules
 * and same 50-day windows as the live rule, dated at each original registration.
 *
 *   npx tsx scripts/backfill-silver-journey.ts           # dry run: shows what it would add
 *   npx tsx scripts/backfill-silver-journey.ts --apply   # writes the entries
 *
 * Safe to re-run: anything already credited is skipped.
 */
import { prisma } from "@/lib/prisma";
import {
  backfillNineTierJourneySilverPoints,
  SILVER_NINE_TIER_JOURNEY_RULE_CODE,
} from "@/lib/points/nine-tier-journey";

async function main() {
  const apply = process.argv.includes("--apply");
  const rule = await prisma.rewardRule.findUniqueOrThrow({ where: { code: SILVER_NINE_TIER_JOURNEY_RULE_CODE } });
  if (!rule.isEnabled) {
    console.log("SILVER_NINE_TIER_JOURNEY is off. Enable it in Admin → Reward Rules first.");
    return;
  }
  // Registrations after the rule was switched on are already credited live.
  const before = rule.updatedAt;

  const result = await backfillNineTierJourneySilverPoints({ before, apply });
  const users = await prisma.user.findMany({
    where: { id: { in: [...result.pointsByUser.keys()] } },
    select: { id: true, memberId: true },
  });
  const memberIdOf = new Map(users.map((u) => [u.id, u.memberId]));

  console.log(apply ? "APPLIED" : "DRY RUN (nothing written; add --apply to write)");
  console.log(`Rule switched on at: ${before.toISOString()}`);
  console.log(`Past registrations checked: ${result.placementsChecked}`);
  console.log(`Silver entries ${apply ? "created" : "to create"}: ${result.entriesToCreate}`);
  console.log(`Already credited (skipped): ${result.alreadyAwarded}`);
  console.log(`Members receiving Silver: ${result.pointsByUser.size}`);
  const top = [...result.pointsByUser].sort((a, b) => b[1] - a[1]);
  for (const [userId, pts] of top) console.log(`  ${memberIdOf.get(userId) ?? userId}: +${pts}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
