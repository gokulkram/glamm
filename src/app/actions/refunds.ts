"use server";

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRazorpayClient, isRazorpayConfigured, toPaise } from "@/lib/razorpay";

async function requireAdminSession() {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login?callbackUrl=/admin/orders");
  if (session.user.role !== "SUPER_ADMIN") redirect("/dashboard");
  return session;
}

export async function requestRefund(
  orderId: string,
  reason: string,
): Promise<{ ok: boolean; error?: string }> {
  await requireAdminSession();

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return { ok: false, error: "Order not found." };
  if (order.status !== "PAID") {
    return { ok: false, error: "Only a paid order can be refunded." };
  }

  const payment = await prisma.payment.findFirst({
    where: { orderId: order.id, status: "PAID" },
    orderBy: { createdAt: "desc" },
  });
  if (!payment?.gatewayPaymentId) {
    return { ok: false, error: "No verified payment found for this order." };
  }

  if (!isRazorpayConfigured()) {
    await prisma.refund.create({
      data: { orderId: order.id, amount: order.amount, reason, status: "REQUESTED" },
    });
    return {
      ok: false,
      error: "Refund request recorded, but the payment gateway isn't configured to process it yet.",
    };
  }

  try {
    const razorpay = getRazorpayClient();
    await razorpay.payments.refund(payment.gatewayPaymentId, {
      amount: toPaise(order.amount.toString()),
    });
  } catch (error) {
    await prisma.refund.create({
      data: { orderId: order.id, amount: order.amount, reason, status: "FAILED" },
    });
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Refund request to the gateway failed.",
    };
  }

  await prisma.$transaction([
    prisma.refund.create({
      data: {
        orderId: order.id,
        amount: order.amount,
        reason,
        status: "PROCESSED",
        processedAt: new Date(),
      },
    }),
    prisma.order.update({ where: { id: order.id }, data: { status: "REFUNDED" } }),
    prisma.payment.update({ where: { id: payment.id }, data: { status: "REFUNDED" } }),
  ]);

  return { ok: true };
}
