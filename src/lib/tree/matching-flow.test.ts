import { describe, it, expect, beforeAll, afterAll, vi } from "vitest";

// Keep auto match off regardless of the dev database's setting, so this test
// never moves its member under a real List B member.
vi.mock("@/lib/settings", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/settings")>();
  return { ...actual, getSettingStrings: async (keys: string[]) => Object.fromEntries(keys.map((k) => [k, "false"])) };
});

import { prisma } from "@/lib/prisma";
import { markOrderPaid } from "@/lib/payments/activate-order";
import { getListA, isAwaitingMatching, matchMember, placeDirectEntryMember } from "@/lib/tree/matching";

const EMAIL = "dph-vitest-matching-flow@example.com";

describe("Direct Entry: payment before matching", () => {
  let userId: string;
  let orderId: string;

  async function cleanup() {
    const users = await prisma.user.findMany({ where: { email: EMAIL }, select: { id: true } });
    const ids = users.map((u) => u.id);
    await prisma.invoice.deleteMany({ where: { order: { userId: { in: ids } } } });
    await prisma.bonusPointLedger.deleteMany({ where: { userId: { in: ids } } });
    await prisma.order.deleteMany({ where: { userId: { in: ids } } });
    await prisma.treePlacement.deleteMany({ where: { userId: { in: ids } } });
    await prisma.registration.deleteMany({ where: { userId: { in: ids } } });
    await prisma.user.deleteMany({ where: { id: { in: ids } } });
  }

  beforeAll(async () => {
    await cleanup();
    const user = await prisma.user.create({
      data: {
        memberId: "DPHVITESTMFL",
        name: "Matching Flow Test",
        email: EMAIL,
        mobile: "9700000078",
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
        orderNumber: `ORD-VITEST-MFL-${Date.now()}`,
        userId,
        amount: 300,
        purpose: "REGISTRATION_DIRECT",
        status: "CREATED",
        registration: { connect: { id: user.registrations[0]!.id } },
      },
    });
    orderId = order.id;
    await placeDirectEntryMember(userId);
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("keeps an unpaid member out of List A and refuses to match them", async () => {
    expect((await getListA()).some((m) => m.userId === userId)).toBe(false);
    expect(await isAwaitingMatching(userId)).toBe(true);
    await expect(matchMember(userId, userId)).rejects.toThrow(/payment/);
  });

  it("puts the member in List A once paid, still waiting for matching (no level chart yet)", async () => {
    await markOrderPaid(orderId);
    expect((await getListA()).some((m) => m.userId === userId)).toBe(true);
    expect(await isAwaitingMatching(userId)).toBe(true);
  });
});
