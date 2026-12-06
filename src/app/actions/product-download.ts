"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createDownloadToken } from "@/lib/download-token";

/**
 * The member's free-product step after a paid registration: picks the product
 * (if none is picked yet — a one-time choice) and returns a short-lived
 * download token for it. The download itself happens at /api/downloads/[token].
 */
export async function prepareProductDownload(
  orderId: string,
  productId: string | null,
): Promise<{ ok: true; token: string } | { ok: false; error: string }> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "Log in to download your product." };

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { entitlement: true } });
  if (!order || order.userId !== session.user.id) return { ok: false, error: "Order not found." };
  if (order.status !== "PAID") return { ok: false, error: "This order isn't paid yet." };

  let entitlement = order.entitlement;
  if (!entitlement) {
    if (!productId) return { ok: false, error: "Choose a product first." };
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product || !product.isPublished) return { ok: false, error: "This product isn't available." };
    try {
      entitlement = await prisma.downloadEntitlement.create({
        data: { userId: session.user.id, orderId, productId, maxDownloads: 1 },
      });
    } catch {
      // Picked in another tab at the same moment — use that choice.
      entitlement = await prisma.downloadEntitlement.findUnique({ where: { orderId } });
      if (!entitlement) return { ok: false, error: "Could not save your choice. Try again." };
    }
  } else if (productId && entitlement.productId !== productId) {
    return { ok: false, error: "You've already chosen a product for this order." };
  }

  if (entitlement.downloadsUsed >= entitlement.maxDownloads) {
    return { ok: false, error: "You've already used the download for this order." };
  }

  return { ok: true, token: await createDownloadToken(entitlement.id) };
}
