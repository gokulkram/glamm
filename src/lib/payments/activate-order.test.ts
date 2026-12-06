import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { markOrderPaid, markPaymentFailed } from "@/lib/payments/activate-order";

const EMAIL = "dph-vitest-activate@example.com";

describe("markOrderPaid / markPaymentFailed", () => {
  let userId: string;
  let orderId: string;
  let registrationId: string;

  beforeAll(async () => {
    await prisma.bonusPointLedger.deleteMany({ where: { user: { email: EMAIL } } });
    await prisma.order.deleteMany({ where: { user: { email: EMAIL } } });
    await prisma.registration.deleteMany({ where: { user: { email: EMAIL } } });
    await prisma.user.deleteMany({ where: { email: EMAIL } });

    const user = await prisma.user.create({
      data: {
        memberId: "DPHVITESTACT",
        name: "Activate Test",
        email: EMAIL,
        mobile: "9700000077",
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
        orderNumber: `ORD-VITEST-ACT-${Date.now()}`,
        userId,
        amount: 200,
        purpose: "REGISTRATION_DIRECT",
        status: "CREATED",
        registration: { connect: { id: registrationId } },
      },
    });
    orderId = order.id;
  });

  afterAll(async () => {
    await prisma.invoice.deleteMany({ where: { orderId } });
    await prisma.bonusPointLedger.deleteMany({ where: { userId } });
    await prisma.order.deleteMany({ where: { id: orderId } });
    await prisma.registration.deleteMany({ where: { id: registrationId } });
    await prisma.user.deleteMany({ where: { id: userId } });
    await prisma.$disconnect();
  });

  it("activates the order, registration, user, and creates an invoice on first call", async () => {
    const result = await markOrderPaid(orderId);
    expect(result.claimed).toBe(true);

    const order = await prisma.order.findUniqueOrThrow({ where: { id: orderId } });
    expect(order.status).toBe("PAID");

    const registration = await prisma.registration.findUniqueOrThrow({ where: { id: registrationId } });
    expect(registration.status).toBe("ACTIVE");

    const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } });
    expect(user.status).toBe("ACTIVE");

    const invoice = await prisma.invoice.findUnique({ where: { orderId } });
    expect(invoice?.invoiceNumber).toContain("INV-");
  });

  it("is idempotent — a second call does nothing and reports already_processed", async () => {
    const result = await markOrderPaid(orderId);
    expect(result).toEqual({ claimed: false, reason: "already_processed" });

    const invoiceCount = await prisma.invoice.count({ where: { orderId } });
    expect(invoiceCount).toBe(1);
  });

  it("markPaymentFailed does not downgrade an already-PAID payment", async () => {
    const payment = await prisma.payment.create({
      data: {
        orderId,
        gatewayOrderId: `order_test_${Date.now()}`,
        amount: 200,
        status: "PAID",
        idempotencyKey: `idem_${Date.now()}`,
      },
    });

    await markPaymentFailed(payment.id);

    const unchanged = await prisma.payment.findUniqueOrThrow({ where: { id: payment.id } });
    expect(unchanged.status).toBe("PAID");

    await prisma.payment.delete({ where: { id: payment.id } });
  });
});
