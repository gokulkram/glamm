/**
 * One-off catch-up for re-entry Bonus Points: credits re-entry positions for the
 * paid Re-Registrations placed in their legs before re-entry positions earned
 * their own Bonus Points. Same 9-tier / 50-day rule as the live one, dated at
 * each original re-registration.
 *
 *   npx tsx scripts/backfill-reentry-bonus.ts           # dry run: shows what it would add
 *   npx tsx scripts/backfill-reentry-bonus.ts --apply   # writes the entries
 *
 * Safe to re-run: anything already credited is skipped.
 */
import { prisma } from "@/lib/prisma";
import { backfillReEntryJourneyBonusPoints } from "@/lib/points/nine-tier-journey";

async function main() {
  const apply = process.argv.includes("--apply");
  const result = await backfillReEntryJourneyBonusPoints({ apply });

  const users = await prisma.user.findMany({
    where: { id: { in: [...new Set(result.entries.map((e) => e.userId))] } },
    select: { id: true, memberId: true },
  });
  const memberIdOf = new Map(users.map((u) => [u.id, u.memberId]));

  console.log(apply ? "APPLIED" : "DRY RUN (nothing written; add --apply to write)");
  console.log(`Paid re-entry positions checked: ${result.postsChecked}`);
  console.log(`Bonus entries ${apply ? "created" : "to create"}: ${result.entries.length}`);
  for (const e of result.entries) {
    console.log(`  ${memberIdOf.get(e.userId) ?? e.userId} (re-entry position ${e.reEntryPlacementId}): +${e.points}`);
  }
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
