import { describe, it, expect, vi, beforeAll, afterAll, beforeEach } from "vitest";
import { createHmac } from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

vi.mock("next-auth", () => ({ getServerSession: vi.fn() }));

import { getServerSession } from "next-auth";
import { POST } from "@/app/api/payments/verify/route";

const mockedGetServerSession = getServerSession as unknown as ReturnType<typeof vi.fn>;
const KEY_SECRET = "test_key_secret_for_verify_route";
const EMAIL = "dph-vitest-verify@example.com";

function makeRequest(body: unknown) {
  return new NextRequest("http://localhost:3000/api/payments/verify", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
}

function sign(orderId: string, paymentId: string) {
  return createHmac("sha256", KEY_SECRET).update(`${orderId}|${paymentId}`).digest("hex");
}

describe("POST /api/payments/verify", () => {
  let userId: string;
  let otherUserId: string;
  let orderId: string;
  let otherOrderId: string;
  const gatewayOrderId = `order_verify_test_${Date.now()}`;
  const otherGatewayOrderId = `order_verify_other_${Date.now()}`;
  const gatewayPaymentId = `pay_verify_test_${Date.now()}`;

  beforeAll(() => {
    process.env.RAZORPAY_KEY_SECRET = KEY_SECRET;
  });

  beforeEach(async () => {
    const emailFilter = { contains: "dph-vitest-verify" };
    await prisma.invoice.deleteMany({ where: { order: { user: { email: emailFilter } } } });
    await prisma.payment.deleteMany({ where: { order: { user: { email: emailFilter } } } });
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: emailFilter } } });
    await prisma.order.deleteMany({ where: { user: { email: emailFilter } } });
    await prisma.registration.deleteMany({ where: { user: { email: emailFilter } } });
    await prisma.user.deleteMany({ where: { email: emailFilter } });

    const user = await prisma.user.create({
      data: {
        memberId: "DPHVITESTVFY",
        name: "Verify Test",
        email: EMAIL,
        mobile: "9700000066",
        passwordHash: "x",
        role: "MEMBER",
        status: "PENDING",
        registrations: { create: { method: "DIRECT_ENTRY", status: "PENDING" } },
      },
      include: { registrations: true },
    });
    userId = user.id;

    const order = await prisma.order.create({
      data: {
        orderNumber: `ORD-VFY-${Date.now()}`,
        userId,
        amount: 200,
        purpose: "REGISTRATION_DIRECT",
        status: "CREATED",
        registration: { connect: { id: user.registrations[0]!.id } },
      },
    });
    orderId = order.id;

    await prisma.payment.create({
      data: {
        orderId,
        gatewayOrderId,
        amount: 200,
        status: "CREATED",
        idempotencyKey: `idem_vfy_${Date.now()}`,
      },
    });

    // A second, unrelated user+order whose cheap order an attacker might
    // try to swap a genuine signature onto.
    otherUserId = (
      await prisma.user.create({
        data: {
          memberId: "DPHVITESTVFY2",
          name: "Other User",
          email: "dph-vitest-verify-other@example.com",
          mobile: "9700000067",
          passwordHash: "x",
          role: "MEMBER",
          status: "ACTIVE",
        },
      })
    ).id;
    otherOrderId = (
      await prisma.order.create({
        data: {
          orderNumber: `ORD-VFY-OTHER-${Date.now()}`,
          userId: otherUserId,
          amount: 200,
          purpose: "REGISTRATION_DIRECT",
          status: "CREATED",
        },
      })
    ).id;
    await prisma.payment.create({
      data: {
        orderId: otherOrderId,
        gatewayOrderId: otherGatewayOrderId,
        amount: 200,
        status: "CREATED",
        idempotencyKey: `idem_vfy_other_${Date.now()}`,
      },
    });
  });

  afterAll(async () => {
    await prisma.invoice.deleteMany({ where: { order: { user: { email: { contains: "dph-vitest-verify" } } } } });
    await prisma.payment.deleteMany({ where: { order: { user: { email: { contains: "dph-vitest-verify" } } } } });
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: { contains: "dph-vitest-verify" } } } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: "dph-vitest-verify" } } } });
    await prisma.registration.deleteMany({ where: { user: { email: { contains: "dph-vitest-verify" } } } });
    await prisma.user.deleteMany({ where: { email: { contains: "dph-vitest-verify" } } });
    await prisma.$disconnect();
  });

  it("rejects when not authenticated", async () => {
    mockedGetServerSession.mockResolvedValueOnce(null);
    const res = await POST(makeRequest({ orderId }));
    expect(res.status).toBe(401);
  });

  it("marks the order PAID on a valid signature", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: userId } });
    const signature = sign(gatewayOrderId, gatewayPaymentId);

    const res = await POST(
      makeRequest({
        orderId,
        razorpay_order_id: gatewayOrderId,
        razorpay_payment_id: gatewayPaymentId,
        razorpay_signature: signature,
      }),
    );
    expect(res.status).toBe(200);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("PAID");
  });

  it("rejects a genuinely-signed payment replayed against a different order (order-swap attack)", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: otherUserId } });
    // Attacker genuinely paid for `orderId`'s Razorpay order but submits it
    // against `otherOrderId`, hoping to activate that one instead.
    const signature = sign(gatewayOrderId, gatewayPaymentId);

    const res = await POST(
      makeRequest({
        orderId: otherOrderId,
        razorpay_order_id: gatewayOrderId,
        razorpay_payment_id: gatewayPaymentId,
        razorpay_signature: signature,
      }),
    );
    expect(res.status).toBe(400);

    const otherOrder = await prisma.order.findUniqueOrThrow({ where: { id: otherOrderId } });
    expect(otherOrder.status).toBe("CREATED");
  });

  it("rejects a tampered signature and marks the payment attempt FAILED", async () => {
    mockedGetServerSession.mockResolvedValue({ user: { id: userId } });

    const res = await POST(
      makeRequest({
        orderId,
        razorpay_order_id: gatewayOrderId,
        razorpay_payment_id: gatewayPaymentId,
        razorpay_signature: "0".repeat(64),
      }),
    );
    expect(res.status).toBe(400);

    const payment = await prisma.payment.findFirstOrThrow({ where: { gatewayOrderId } });
    expect(payment.status).toBe("FAILED");

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("CREATED");
  });
});
