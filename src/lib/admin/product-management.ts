import { prisma } from "@/lib/prisma";

/** One row per completed product sale (a DownloadEntitlement is only ever created once an order is paid). */
export async function getProductSalesHistory() {
  return prisma.downloadEntitlement.findMany({
    include: {
      user: { select: { memberId: true, name: true } },
      product: { select: { name: true } },
      order: { select: { orderNumber: true, amount: true, status: true, createdAt: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}

export async function getDownloadHistory(take = 200) {
  return prisma.downloadLog.findMany({
    include: {
      user: { select: { memberId: true, name: true } },
      entitlement: { include: { product: { select: { name: true } } } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
}

/** Same base data as sales history, but this is the admin's entry point for editing maxDownloads. */
export async function getDownloadPermissions() {
  return prisma.downloadEntitlement.findMany({
    include: {
      user: { select: { memberId: true, name: true } },
      product: { select: { name: true } },
    },
    orderBy: { createdAt: "desc" },
  });
}
