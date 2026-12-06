import { randomUUID } from "crypto";
import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { getRazorpayClient, isRazorpayConfigured, toPaise } from "@/lib/razorpay";
import { canPayOrder } from "@/lib/payments/can-pay";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  if (!isRazorpayConfigured()) {
    return NextResponse.json(
      {
        error:
          "Payment gateway is not configured yet. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in .env (Test Mode keys from the Razorpay dashboard) to enable payments.",
      },
      { status: 503 },
    );
  }

  const body = await request.json().catch(() => null);
  const orderId = body?.orderId;
  if (typeof orderId !== "string") {
    return NextResponse.json({ error: "orderId is required." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !(await canPayOrder(order.id, session.user.id))) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }
  if (order.status === "PAID" || order.status === "REFUNDED") {
    return NextResponse.json({ error: "This order has already been paid." }, { status: 409 });
  }

  const existingPayment = await prisma.payment.findFirst({
    where: { orderId: order.id, status: "CREATED" },
    orderBy: { createdAt: "desc" },
  });
  if (existingPayment) {
    return NextResponse.json({
      razorpayOrderId: existingPayment.gatewayOrderId,
      amountPaise: toPaise(order.amount.toString()),
      currency: order.currency,
      keyId: process.env.RAZORPAY_KEY_ID,
      orderDbId: order.id,
    });
  }

  const razorpay = getRazorpayClient();
  const razorpayOrder = await razorpay.orders.create({
    amount: toPaise(order.amount.toString()),
    currency: order.currency,
    receipt: order.orderNumber,
    notes: { internalOrderId: order.id },
  });

  await prisma.payment.create({
    data: {
      orderId: order.id,
      gatewayOrderId: razorpayOrder.id,
      amount: order.amount,
      status: "CREATED",
      idempotencyKey: randomUUID(),
    },
  });

  return NextResponse.json({
    razorpayOrderId: razorpayOrder.id,
    amountPaise: toPaise(order.amount.toString()),
    currency: order.currency,
    keyId: process.env.RAZORPAY_KEY_ID,
    orderDbId: order.id,
  });
}
