import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { deactivateExpiredUnpaidRegistrations } from "@/lib/waiting-payment";
import { deleteUnpaidRegistrationAccount } from "@/lib/registration/delete-unpaid";
import { canPayOrder } from "@/lib/payments/can-pay";
import { placeAsNewRoot, placeUnderSponsor } from "@/lib/tree/placement";

const PREFIX = "dph-vitest-pending-admin";
const DAY = 24 * 60 * 60 * 1000;

async function makeMember(tag: string, mobile: string, status: "PENDING" | "ACTIVE" = "PENDING") {
  return prisma.user.create({
    data: {
      memberId: `DPHVT${tag}`,
      name: `Pending ${tag}`,
      email: `${PREFIX}-${tag.toLowerCase()}@example.com`,
      mobile,
      passwordHash: "x",
      role: "MEMBER",
      status,
      profile: { create: { referralCode: `DPHVT${tag}` } },
    },
  });
}

async function makeOrder(userId: string, status: "CREATED" | "PAID", ageDays = 0) {
  const at = new Date(Date.now() - ageDays * DAY);
  return prisma.order.create({
    data: {
      orderNumber: `ORD-VT-PA-${userId.slice(-6)}-${status}-${Math.random().toString(36).slice(2, 8)}`,
      userId,
      amount: 300,
      purpose: "REGISTRATION_REFERRAL",
      status,
      createdAt: at,
      updatedAt: at,
    },
  });
}

async function cleanup() {
  const users = await prisma.user.findMany({ where: { email: { startsWith: PREFIX } }, select: { id: true } });
  const ids = users.map((u) => u.id);
  const placements = (await prisma.treePlacement.findMany({ where: { userId: { in: ids } }, select: { id: true } })).map((p) => p.id);
  for (const model of [prisma.silverPointLedger, prisma.goldenPointLedger, prisma.bonusPointLedger] as const) {
    await (model as typeof prisma.silverPointLedger).deleteMany({ where: { OR: [{ userId: { in: ids } }, { sourceId: { in: placements } }] } });
  }
  await prisma.registration.deleteMany({ where: { userId: { in: ids } } });
  await prisma.referralRelationship.deleteMany({ where: { refereeId: { in: ids } } });
  await prisma.order.deleteMany({ where: { userId: { in: ids } } });
  // children before parents
  await prisma.treePlacement.deleteMany({ where: { userId: { in: ids }, parentId: { not: null } } });
  await prisma.treePlacement.deleteMany({ where: { userId: { in: ids } } });
  await prisma.memberProfile.deleteMany({ where: { userId: { in: ids } } });
  await prisma.user.deleteMany({ where: { id: { in: ids } } });
}

describe("pending payment admin tools", () => {
  beforeAll(cleanup);
  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it("auto-deactivates only never-paid registrations idle for 30+ days", async () => {
    const old = await makeMember("OLD", "9700000101", "ACTIVE");
    await makeOrder(old.id, "CREATED", 31);
    const fresh = await makeMember("NEW", "9700000102");
    await makeOrder(fresh.id, "CREATED", 5);
    const paid = await makeMember("PAI", "9700000103", "ACTIVE");
    await makeOrder(paid.id, "PAID", 40);
    await makeOrder(paid.id, "CREATED", 40); // unpaid re-entry-style order of a paid member

    // Scoped to this test's members — never sweep real accounts from a test.
    const deactivated = await deactivateExpiredUnpaidRegistrations(new Date(), [old.id, fresh.id, paid.id]);
    expect(deactivated).toContain("DPHVTOLD");
    expect(deactivated).not.toContain("DPHVTNEW");
    expect(deactivated).not.toContain("DPHVTPAI");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: old.id } })).status).toBe("INACTIVE");
    expect((await prisma.user.findUniqueOrThrow({ where: { id: paid.id } })).status).toBe("ACTIVE");
  });

  it("lets the sponsor pay, but not a stranger", async () => {
    const sponsor = await makeMember("SPO", "9700000104", "ACTIVE");
    const customer = await makeMember("CUS", "9700000105");
    const order = await makeOrder(customer.id, "CREATED");
    await prisma.registration.create({ data: { userId: customer.id, method: "MEMBER_CREATED", sponsorId: sponsor.id, orderId: order.id } });
    const stranger = await makeMember("STR", "9700000106");

    expect(await canPayOrder(order.id, customer.id)).toBe(true);
    expect(await canPayOrder(order.id, sponsor.id)).toBe(true);
    expect(await canPayOrder(order.id, stranger.id)).toBe(false);
  });

  it("deletes an unpaid account with its pending upline points, but refuses one with members under it", async () => {
    const upline = await makeMember("UPL", "9700000107", "ACTIVE");
    await placeAsNewRoot(upline.id);
    const unpaid = await makeMember("DEL", "9700000108");
    await makeOrder(unpaid.id, "CREATED");
    const placement = await placeUnderSponsor(unpaid.id, upline.id);
    await prisma.silverPointLedger.create({
      data: { userId: upline.id, points: 1, reason: "test", sourceType: "TEST", sourceId: placement.id, status: "PENDING" },
    });

    // The upline has someone under them, so it must be refused.
    expect((await deleteUnpaidRegistrationAccount(upline.id)).ok).toBe(false);

    const res = await deleteUnpaidRegistrationAccount(unpaid.id);
    expect(res.ok).toBe(true);
    expect(await prisma.user.findUnique({ where: { id: unpaid.id } })).toBeNull();
    expect(await prisma.silverPointLedger.count({ where: { sourceId: placement.id } })).toBe(0);
    expect(await prisma.treePlacement.count({ where: { userId: unpaid.id } })).toBe(0);
  });
});
