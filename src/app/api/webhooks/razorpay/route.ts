import { NextResponse, type NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { verifyWebhookSignature } from "@/lib/payments/signature";
import { markOrderPaid, markPaymentFailed } from "@/lib/payments/activate-order";

function isUniqueConstraintOnEventId(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === "P2002" &&
    (error.meta?.target as string[] | undefined)?.includes("eventId")
  );
}

export async function POST(request: NextRequest) {
  // Read the exact raw body — re-parsing/re-serializing JSON before
  // verification can change byte content and invalidate the signature.
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature");
  const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET;

  if (!webhookSecret) {
    return NextResponse.json({ error: "Webhook secret not configured." }, { status: 503 });
  }
  if (!signature || !verifyWebhookSignature({ rawBody, signature, webhookSecret })) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 400 });
  }

  const payload = JSON.parse(rawBody) as {
    event?: string;
    payload?: { payment?: { entity?: { id?: string; order_id?: string } } };
  };
  const event = payload.event ?? "unknown";
  const paymentEntity = payload.payload?.payment?.entity;
  const eventId = `${event}:${paymentEntity?.id ?? "no-payment-id"}`;

  try {
    await prisma.paymentWebhook.create({
      data: { eventId, eventType: event, payload: payload as Prisma.InputJsonValue },
    });
  } catch (error) {
    if (isUniqueConstraintOnEventId(error)) {
      // Razorpay retries deliveries; this exact event was already processed.
      return NextResponse.json({ ok: true, duplicate: true });
    }
    throw error;
  }

  if (event === "payment.captured" && paymentEntity?.order_id && paymentEntity.id) {
    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId: paymentEntity.order_id },
    });
    if (payment) {
      await prisma.payment.updateMany({
        where: { id: payment.id, status: { not: "PAID" } },
        data: {
          gatewayPaymentId: paymentEntity.id,
          status: "PAID",
          rawResponse: paymentEntity as Prisma.InputJsonValue,
        },
      });
      await markOrderPaid(payment.orderId);
    }
  } else if (event === "payment.failed" && paymentEntity?.order_id) {
    const payment = await prisma.payment.findUnique({
      where: { gatewayOrderId: paymentEntity.order_id },
    });
    if (payment) await markPaymentFailed(payment.id);
  }

  await prisma.paymentWebhook.update({ where: { eventId }, data: { processedAt: new Date() } });

  return NextResponse.json({ ok: true });
}
