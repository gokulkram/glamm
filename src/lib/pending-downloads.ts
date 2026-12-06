import { prisma } from "@/lib/prisma";

export type PendingDownload = {
  orderId: string;
  orderNumber: string;
  purpose: string;
  /** Set once a product is picked but not downloaded yet. */
  productName: string | null;
};

/** Where a paid registration's "choose & download your product" step lives. */
export const downloadStepHref = (orderId: string) => `/dashboard/download-product/${orderId}`;

/**
 * Paid registrations whose free product hasn't been downloaded yet — either no
 * product chosen ("Download later") or chosen but never downloaded.
 */
export async function getPendingDownloads(userId: string): Promise<PendingDownload[]> {
  const orders = await prisma.order.findMany({
    where: {
      userId,
      status: "PAID",
      purpose: { startsWith: "REGISTRATION_" },
      OR: [{ entitlement: null }, { entitlement: { downloadsUsed: 0 } }],
    },
    select: { id: true, orderNumber: true, purpose: true, entitlement: { select: { product: { select: { name: true } } } } },
    orderBy: { createdAt: "desc" },
  });
  return orders.map((o) => ({
    orderId: o.id,
    orderNumber: o.orderNumber,
    purpose: o.purpose,
    productName: o.entitlement?.product.name ?? null,
  }));
}
