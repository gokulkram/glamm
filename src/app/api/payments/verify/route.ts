import { NextResponse, type NextRequest } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { verifyCheckoutSignature } from "@/lib/payments/signature";
import { markOrderPaid } from "@/lib/payments/activate-order";
import { canPayOrder } from "@/lib/payments/can-pay";
import { getClientIp, rateLimit } from "@/lib/rate-limit";

export async function POST(request: NextRequest) {
  const session = await getServerSession(authOptions);
  if (!session) return NextResponse.json({ error: "Login required." }, { status: 401 });

  const ip = await getClientIp();
  const limit = rateLimit(`pay-verify:${session.user.id}:${ip}`, 20, 10 * 60 * 1000);
  if (!limit.allowed) {
    return NextResponse.json({ error: "Too many verification attempts. Try again shortly." }, { status: 429 });
  }

  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (!keySecret) {
    return NextResponse.json({ error: "Payment gateway is not configured." }, { status: 503 });
  }

  const body = await request.json().catch(() => null);
  const { orderId, razorpay_order_id, razorpay_payment_id, razorpay_signature } = body ?? {};
  if (!orderId || !razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    return NextResponse.json({ error: "Missing payment verification fields." }, { status: 400 });
  }

  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order || !(await canPayOrder(order.id, session.user.id))) {
    return NextResponse.json({ error: "Order not found." }, { status: 404 });
  }

  // Look up OUR stored record for this order's Razorpay order id — never
  // trust the client's razorpay_order_id on its own, or a signature valid
  // for a different (e.g. cheaper) order could be replayed here.
  const payment = await prisma.payment.findFirst({
    where: { orderId: order.id, gatewayOrderId: razorpay_order_id },
  });
  if (!payment) {
    return NextResponse.json({ error: "No matching payment attempt found for this order." }, { status: 400 });
  }

  const signatureValid = verifyCheckoutSignature({
    razorpayOrderId: payment.gatewayOrderId,
    razorpayPaymentId: razorpay_payment_id,
    signature: razorpay_signature,
    keySecret,
  });

  if (!signatureValid) {
    await prisma.payment.update({
      where: { id: payment.id },
      data: { status: "FAILED" },
    });
    return NextResponse.json({ error: "Payment signature verification failed." }, { status: 400 });
  }

  await prisma.payment.update({
    where: { id: payment.id },
    data: {
      gatewayPaymentId: razorpay_payment_id,
      signature: razorpay_signature,
      status: "PAID",
    },
  });

  await markOrderPaid(order.id);

  return NextResponse.json({ ok: true });
}
