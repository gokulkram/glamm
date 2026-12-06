import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { getRequiredPaymentOrderId } from "@/lib/waiting-payment";

const EMAIL = "dph-vitest-required-payment@example.com";

describe("getRequiredPaymentOrderId", () => {
  let userId: string;
  let firstOrderId: string;

  async function cleanup() {
    const users = await prisma.user.findMany({ where: { email: EMAIL }, select: { id: true } });
    const ids = users.map((u) => u.id);
    await prisma.order.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }

  beforeAll(async () => {
    await cleanup();
    // ACTIVE without paying — how accounts were made while "auto activate" was on.
    const user = await prisma.user.create({
      data: { memberId: "DPHVITESTRQP", name: "Required Pay", email: EMAIL, mobile: "9700000095", passwordHash: "x", role: "MEMBER", status: "ACTIVE" },
    });
    userId = user.id;
    firstOrderId = (
      await prisma.order.create({
        data: { orderNumber: `ORD-VITEST-RQP-1-${Date.now()}`, userId, amount: 300, purpose: "REGISTRATION_DIRECT", status: "CREATED" },
      })
    ).id;
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("sends an ACTIVE member who never paid to their payment page", async () => {
    expect(await getRequiredPaymentOrderId(userId)).toBe(firstOrderId);
  });

  it("lets them in once paid, even with an unpaid re-registration", async () => {
    await prisma.order.update({ where: { id: firstOrderId }, data: { status: "PAID" } });
    await prisma.order.create({
      data: { orderNumber: `ORD-VITEST-RQP-2-${Date.now()}`, userId, amount: 300, purpose: "REGISTRATION_RE", status: "CREATED" },
    });
    expect(await getRequiredPaymentOrderId(userId)).toBeNull();
  });
});
