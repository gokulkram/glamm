"use server";

import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { markOrderPaid } from "@/lib/payments/activate-order";
import { canPayOrder } from "@/lib/payments/can-pay";
import { getClientIp, rateLimit } from "@/lib/rate-limit";
import { logAdminAction } from "@/lib/admin/audit";

const UPI_BONUS_POINTS = 3;
const UPI_BONUS_SOURCE_TYPE = "UPI_SELF_REPORT_BONUS";

/**
 * Self-reported UPI payment confirmation — there's no gateway callback for a
 * raw scan-to-pay QR code, so the payer confirms it themselves. Spoofable by
 * design (anyone can click it without actually paying); accepted tradeoff
 * for now in place of requiring admin verification. The mobile number is
 * recorded for the admin's manual Bonus Point review only — it never
 * triggers anything automatically.
 */
export async function confirmUpiSelfReportedPayment(
  orderId: string,
  mobile: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };

  const trimmedMobile = mobile.trim();
  if (!/^\d{10,15}$/.test(trimmedMobile)) {
    return { ok: false, error: "Enter a valid mobile number (10–15 digits)." };
  }

  const ip = await getClientIp();
  const limit = rateLimit(`upi-self-report:${session.user.id}:${ip}`, 10, 10 * 60 * 1000);
  if (!limit.allowed) return { ok: false, error: "Too many attempts. Try again shortly." };

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !(await canPayOrder(order.id, session.user.id))) {
    return { ok: false, error: "Order not found." };
  }
  if (order.status === "PAID") return { ok: true };
  if (order.status !== "CREATED" && order.status !== "PENDING") {
    return { ok: false, error: `This order is ${order.status.toLowerCase()} and can't be marked paid.` };
  }

  const gatewayOrderId = `upi-self-${order.id}`;
  await prisma.payment.upsert({
    where: { gatewayOrderId },
    update: { selfReportedMobile: trimmedMobile },
    create: {
      orderId: order.id,
      gateway: "upi_self_report",
      gatewayOrderId,
      idempotencyKey: gatewayOrderId,
      status: "PAID",
      amount: order.amount,
      selfReportedMobile: trimmedMobile,
    },
  });

  await markOrderPaid(order.id);

  return { ok: true };
}

/**
 * Admin-only, manual award of the UPI self-report Bonus Points — never
 * automatic. Always credits the order's own owner (never a phone-number
 * lookup, which could be typo'd or point at the wrong account). Idempotent:
 * safe to click more than once for the same payment.
 */
export async function awardUpiBonusPoints(
  paymentId: string,
): Promise<{ ok: boolean; error?: string }> {
  const session = await getServerSession(authOptions);
  if (!session) return { ok: false, error: "You must be logged in." };
  if (session.user.role !== "SUPER_ADMIN") return { ok: false, error: "Not authorized." };

  const payment = await prisma.payment.findUnique({
    where: { id: paymentId },
    include: { order: true },
  });
  if (!payment) return { ok: false, error: "Payment not found." };
  if (payment.gateway !== "upi_self_report" || payment.status !== "PAID") {
    return { ok: false, error: "Only a paid, self-reported UPI payment can be awarded." };
  }

  const existing = await prisma.bonusPointLedger.findFirst({
    where: { sourceType: UPI_BONUS_SOURCE_TYPE, sourceId: paymentId },
  });
  if (existing) return { ok: false, error: "Already awarded for this payment." };

  await prisma.bonusPointLedger.create({
    data: {
      userId: payment.order.userId,
      points: UPI_BONUS_POINTS,
      reason: "UPI self-reported payment manually verified by admin.",
      sourceType: UPI_BONUS_SOURCE_TYPE,
      sourceId: paymentId,
      status: "APPROVED",
    },
  });

  await logAdminAction({
    actorId: session.user.id,
    action: "AWARD_UPI_BONUS_POINTS",
    targetType: "Payment",
    targetId: paymentId,
    metadata: { points: UPI_BONUS_POINTS, orderId: payment.orderId },
  });

  return { ok: true };
}
