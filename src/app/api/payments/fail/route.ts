import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { canPayOrder } from "@/lib/payments/can-pay";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const body = await request.json().catch(() => null);
  const razorpayOrderId = body?.razorpay_order_id;
  if (typeof razorpayOrderId !== "string") {
    return NextResponse.json({ error: "razorpay_order_id is required." }, { status: 400 });
  }

  const payment = await prisma.payment.findFirst({
    where: { gatewayOrderId: razorpayOrderId },
  });
  if (!payment || !(await canPayOrder(payment.orderId, session.user.id))) return NextResponse.json({ ok: true });

  await prisma.payment.updateMany({
    where: { id: payment.id, status: { notIn: ["PAID", "REFUNDED"] } },
    data: { status: "FAILED" },
  });

  return NextResponse.json({ ok: true });
}
