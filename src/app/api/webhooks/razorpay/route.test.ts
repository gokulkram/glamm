import { describe, it, expect, beforeAll, afterAll, beforeEach } from "vitest";
import { createHmac } from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { POST } from "@/app/api/webhooks/razorpay/route";

const WEBHOOK_SECRET = "test_webhook_secret_for_vitest";
const EMAIL = "dph-vitest-webhook@example.com";

function makeRequest(body: string, signature: string) {
  return new NextRequest("http://localhost:3000/api/webhooks/razorpay", {
    method: "POST",
    headers: { "x-razorpay-signature": signature, "content-type": "application/json" },
    body,
  });
}

function sign(body: string) {
  return createHmac("sha256", WEBHOOK_SECRET).update(body).digest("hex");
}

describe("POST /api/webhooks/razorpay", () => {
  let userId: string;
  let orderId: string;
  let registrationId: string;
  let paymentId: string;
  const gatewayOrderId = `order_webhook_test_${Date.now()}`;
  const gatewayPaymentId = `pay_webhook_test_${Date.now()}`;

  beforeAll(() => {
    process.env.RAZORPAY_WEBHOOK_SECRET = WEBHOOK_SECRET;
  });

  beforeEach(async () => {
    await prisma.paymentWebhook.deleteMany({ where: { eventType: { in: ["payment.captured", "payment.failed"] } } });
    await prisma.invoice.deleteMany({ where: { order: { user: { email: EMAIL } } } });
    await prisma.payment.deleteMany({ where: { gatewayOrderId } });
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: EMAIL } } });
    await prisma.order.deleteMany({ where: { user: { email: EMAIL } } });
    await prisma.registration.deleteMany({ where: { user: { email: EMAIL } } });
    await prisma.user.deleteMany({ where: { email: EMAIL } });

    const user = await prisma.user.create({
      data: {
        memberId: "DPHVITESTWH1",
        name: "Webhook Test",
        email: EMAIL,
        mobile: "9700000088",
        passwordHash: "x",
        role: "MEMBER",
        status: "PENDING",
        registrations: { create: { method: "DIRECT_ENTRY", status: "PENDING" } },
      },
      include: { registrations: true },
    });
    userId = user.id;
    registrationId = user.registrations[0]!.id;

    const order = await prisma.order.create({
      data: {
        orderNumber: `ORD-WH-${Date.now()}`,
        userId,
        amount: 200,
        purpose: "REGISTRATION_DIRECT",
        status: "CREATED",
        registration: { connect: { id: registrationId } },
      },
    });
    orderId = order.id;

    const payment = await prisma.payment.create({
      data: {
        orderId,
        gatewayOrderId,
        amount: 200,
        status: "CREATED",
        idempotencyKey: `idem_wh_${Date.now()}`,
      },
    });
    paymentId = payment.id;
  });

  afterAll(async () => {
    await prisma.paymentWebhook.deleteMany({ where: { eventType: { in: ["payment.captured", "payment.failed"] } } });
    await prisma.payment.deleteMany({ where: { orderId } });
    await prisma.invoice.deleteMany({ where: { orderId } });
    await prisma.bonusPointLedger.deleteMany({ where: { userId } });
    await prisma.order.deleteMany({ where: { id: orderId } });
    await prisma.registration.deleteMany({ where: { id: registrationId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("rejects a request with an invalid signature and makes no DB changes", async () => {
    const body = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: gatewayPaymentId, order_id: gatewayOrderId } } },
    });
    const res = await POST(makeRequest(body, "0".repeat(64)));
    expect(res.status).toBe(400);

    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    expect(payment.status).toBe("CREATED");
  });

  it("activates the order on a validly signed payment.captured event", async () => {
    const body = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: gatewayPaymentId, order_id: gatewayOrderId } } },
    });
    const res = await POST(makeRequest(body, sign(body)));
    expect(res.status).toBe(200);

    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    expect(payment.status).toBe("PAID");
    expect(payment.gatewayPaymentId).toBe(gatewayPaymentId);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("PAID");

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.status).toBe("ACTIVE");
  });

  it("handles a duplicate delivery of the same event idempotently", async () => {
    const body = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: gatewayPaymentId, order_id: gatewayOrderId } } },
    });

    const first = await POST(makeRequest(body, sign(body)));
    expect(first.status).toBe(200);

    const second = await POST(makeRequest(body, sign(body)));
    const secondBody = await second.json();
    expect(second.status).toBe(200);
    expect(secondBody.duplicate).toBe(true);

    const webhookRows = await prisma.paymentWebhook.count({
      where: { eventType: "payment.captured" },
    });
    expect(webhookRows).toBe(1);
  });

  it("marks the payment FAILED on a validly signed payment.failed event", async () => {
    const body = JSON.stringify({
      event: "payment.failed",
      payload: { payment: { entity: { id: gatewayPaymentId, order_id: gatewayOrderId } } },
    });
    const res = await POST(makeRequest(body, sign(body)));
    expect(res.status).toBe(200);

    const payment = await prisma.payment.findUniqueOrThrow({ where: { id: paymentId } });
    expect(payment.status).toBe("FAILED");

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("CREATED");
  });
});
