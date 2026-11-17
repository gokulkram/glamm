/** Removes everything created by `npm run db:seed-under -- <memberId>`. Safe to run anytime. */
import { prisma } from "@/lib/prisma";
import { deleteMemberPhoto } from "@/lib/public-storage";

async function main() {
  const targetMemberId = process.argv[2];
  if (!targetMemberId) {
    throw new Error("Usage: npm run db:clear-under -- <memberId>");
  }
  const tag = targetMemberId.trim().toUpperCase();
  const emailFilter = `sub.${tag.toLowerCase()}.`;

  const users = await prisma.user.findMany({
    where: { email: { contains: emailFilter } },
    select: { photoUrl: true },
  });

  await prisma.referralRelationship.deleteMany({ where: { referee: { email: { contains: emailFilter } } } });
  await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: emailFilter } } } });
  await prisma.registration.deleteMany({ where: { user: { email: { contains: emailFilter } } } });
  await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: emailFilter } } } });
  const { count } = await prisma.user.deleteMany({ where: { email: { contains: emailFilter } } });

  for (const user of users) {
    await deleteMemberPhoto(user.photoUrl);
  }

  console.log(`Removed ${count} sample members placed under ${tag}.`);
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
