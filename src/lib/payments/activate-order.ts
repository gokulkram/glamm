import { prisma } from "@/lib/prisma";
import { grantOnlinePaymentBonusPoints, grantRegistrationPaymentBonusPoints } from "@/lib/points/bonus-rules";
import { autoMatchPaidDirectEntryMember } from "@/lib/tree/matching";
import { grantReEntryJourneyBonusPoints } from "@/lib/points/nine-tier-journey";

/**
 * Idempotently transitions an Order to PAID and activates the related
 * account. Safe to call twice for the same order (e.g. once from the
 * client-side verify callback and once from the webhook) — only the first
 * caller actually applies the change, via an atomic conditional update.
 */
export async function markOrderPaid(orderId: string) {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: { registration: true },
  });
  if (!order) return { claimed: false as const, reason: "order_not_found" as const };

  const claim = await prisma.order.updateMany({
    where: { id: orderId, status: { not: "PAID" } },
    data: { status: "PAID" },
  });

  if (claim.count === 0) {
    return { claimed: false as const, reason: "already_processed" as const };
  }

  await prisma.$transaction([
    ...(order.registration
      ? [
          prisma.registration.update({
            where: { id: order.registration.id },
            data: { status: "ACTIVE" },
          }),
        ]
      : []),
    prisma.user.updateMany({
      where: { id: order.userId, status: "PENDING" },
      data: { status: "ACTIVE" },
    }),
    prisma.invoice.upsert({
      where: { orderId },
      update: {},
      create: { orderId, invoiceNumber: `INV-${order.orderNumber}` },
    }),
  ]);

  if (order.purpose === "PRODUCT_PURCHASE") {
    await grantOnlinePaymentBonusPoints(order.id, order.userId);
  } else if (order.purpose.startsWith("REGISTRATION_")) {
    await grantRegistrationPaymentBonusPoints(order.id, order.userId);
  }

  // Direct Entry: only a paid member goes into matching. With auto match on
  // they're placed now; otherwise they wait in List A for the admin.
  if (order.purpose === "REGISTRATION_DIRECT") {
    await autoMatchPaidDirectEntryMember(order.userId).catch(() => false);
  }

  // Re-Registration: the newly paid re-entry position is a "post" for the
  // re-entry positions above it, which earn their own Bonus Points.
  if (order.purpose === "REGISTRATION_RE") {
    const position = await prisma.reEntryPlacement.findUnique({ where: { orderId: order.id }, select: { id: true } });
    if (position) await grantReEntryJourneyBonusPoints(position.id);
  }

  return { claimed: true as const };
}

export async function markPaymentFailed(paymentId: string) {
  await prisma.payment.updateMany({
    where: { id: paymentId, status: { notIn: ["PAID", "REFUNDED"] } },
    data: { status: "FAILED" },
  });
}
