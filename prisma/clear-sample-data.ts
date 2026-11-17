/** Removes everything created by `npm run db:seed-sample`. Safe to run anytime. */
import { prisma } from "@/lib/prisma";
import { deletePrivateFile } from "@/lib/storage";
import { deleteMemberPhoto } from "@/lib/public-storage";

async function main() {
  const demoFiles = await prisma.productFile.findMany({
    where: { product: { slug: { startsWith: "demo-" } } },
    select: { storageKey: true },
  });
  const demoUsers = await prisma.user.findMany({
    where: { memberId: { startsWith: "DEMO0" } },
    select: { photoUrl: true },
  });

  await prisma.downloadEntitlement.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.downloadEntitlement.deleteMany({ where: { product: { slug: { startsWith: "demo-" } } } });
  await prisma.invoice.deleteMany({ where: { order: { user: { email: { contains: "demo." } } } } });
  await prisma.payment.deleteMany({ where: { order: { user: { email: { contains: "demo." } } } } });
  await prisma.order.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.referralRelationship.deleteMany({ where: { referee: { email: { contains: "demo." } } } });
  await prisma.treePlacement.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.registration.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  await prisma.memberProfile.deleteMany({ where: { user: { email: { contains: "demo." } } } });
  const { count: usersDeleted } = await prisma.user.deleteMany({ where: { memberId: { startsWith: "DEMO0" } } });

  await prisma.productFile.deleteMany({ where: { product: { slug: { startsWith: "demo-" } } } });
  const { count: productsDeleted } = await prisma.product.deleteMany({ where: { slug: { startsWith: "demo-" } } });

  for (const file of demoFiles) {
    await deletePrivateFile(file.storageKey);
  }
  for (const user of demoUsers) {
    await deleteMemberPhoto(user.photoUrl);
  }

  console.log(`Removed ${usersDeleted} sample members and ${productsDeleted} sample products.`);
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
