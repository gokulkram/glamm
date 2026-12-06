import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { prisma } from "@/lib/prisma";
import { placeReEntryAsNewRoot, placeReEntryUnderPlacement } from "@/lib/reentry/placement";

const EMAIL_FILTER = "dph-vitest-reentry-placement";
let orderCounter = 0;

async function makeUser(memberId: string, email: string) {
  return prisma.user.create({
    data: {
      memberId,
      name: memberId,
      email,
      mobile: `97${memberId.slice(-8).padStart(8, "0")}`,
      passwordHash: "x",
      role: "MEMBER",
      status: "ACTIVE",
    },
  });
}

async function makeOrder(userId: string) {
  orderCounter += 1;
  return prisma.order.create({
    data: {
      orderNumber: `ORD-VITEST-REENTRY-${Date.now()}-${orderCounter}`,
      userId,
      amount: 300,
      purpose: "REGISTRATION_RE",
    },
  });
}

describe("re-entry placement (independent spillover tree)", () => {
  beforeAll(async () => {
    await prisma.reEntryPlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
  });

  afterAll(async () => {
    await prisma.reEntryPlacement.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.order.deleteMany({ where: { user: { email: { contains: EMAIL_FILTER } } } });
    await prisma.user.deleteMany({ where: { email: { contains: EMAIL_FILTER } } });
    await prisma.$disconnect();
  });

  it("places a re-entry with no target as a new standalone root", async () => {
    const user = await makeUser("DPHREROOT1", `${EMAIL_FILTER}-root1@example.com`);
    const order = await makeOrder(user.id);
    const placement = await placeReEntryAsNewRoot(user.id, order.id);
    expect(placement.parentId).toBeNull();
    expect(placement.level).toBe(0);
    expect(placement.path).toBe(placement.id);
    expect(placement.orderId).toBe(order.id);
  });

  it("fills a target's 3 slots before spilling over onto its children", async () => {
    const root = await makeUser("DPHREROOT2", `${EMAIL_FILTER}-root2@example.com`);
    const rootOrder = await makeOrder(root.id);
    const rootPlacement = await placeReEntryAsNewRoot(root.id, rootOrder.id);

    const children = [];
    for (let i = 1; i <= 3; i++) {
      const child = await makeUser(`DPHRECH${i}`, `${EMAIL_FILTER}-child${i}@example.com`);
      const order = await makeOrder(child.id);
      children.push(await placeReEntryUnderPlacement(child.id, order.id, rootPlacement.id));
    }

    expect(children.map((c) => c.position).sort()).toEqual([1, 2, 3]);
    for (const child of children) {
      expect(child.parentId).toBe(rootPlacement.id);
      expect(child.level).toBe(1);
    }

    const fourthUser = await makeUser("DPHRECH4", `${EMAIL_FILTER}-child4@example.com`);
    const fourthOrder = await makeOrder(fourthUser.id);
    const fourthPlacement = await placeReEntryUnderPlacement(fourthUser.id, fourthOrder.id, rootPlacement.id);

    expect(fourthPlacement.level).toBe(2);
    expect(children.map((c) => c.id)).toContain(fourthPlacement.parentId);
    expect(fourthPlacement.path.startsWith(`${rootPlacement.path}.`)).toBe(true);
  });

  it("rejects placement under a target that doesn't exist", async () => {
    const user = await makeUser("DPHRENOTARGET", `${EMAIL_FILTER}-notarget@example.com`);
    const order = await makeOrder(user.id);
    await expect(placeReEntryUnderPlacement(user.id, order.id, "does-not-exist")).rejects.toThrow(
      /no longer exists/i,
    );
  });

  it("never produces two children of the same parent with the same position", async () => {
    const root = await makeUser("DPHREROOT3", `${EMAIL_FILTER}-root3@example.com`);
    const rootOrder = await makeOrder(root.id);
    const rootPlacement = await placeReEntryAsNewRoot(root.id, rootOrder.id);

    const placements = [];
    for (let i = 1; i <= 6; i++) {
      const child = await makeUser(`DPHREBULK${i}`, `${EMAIL_FILTER}-bulk${i}@example.com`);
      const order = await makeOrder(child.id);
      placements.push(await placeReEntryUnderPlacement(child.id, order.id, rootPlacement.id));
    }

    const seen = new Set<string>();
    for (const p of placements) {
      const key = `${p.parentId}:${p.position}`;
      expect(seen.has(key)).toBe(false);
      seen.add(key);
    }
  });

  it("keeps the main TreePlacement tree completely untouched", async () => {
    const user = await makeUser("DPHREISOLATE", `${EMAIL_FILTER}-isolate@example.com`);
    const order = await makeOrder(user.id);
    await placeReEntryAsNewRoot(user.id, order.id);

    const mainPlacement = await prisma.treePlacement.findUnique({ where: { userId: user.id } });
    expect(mainPlacement).toBeNull();
  });
});
